export class ApiError extends Error {
  constructor(message, {
    kind,
    status = null,
    code = null,
    details = null,
    url = null,
    cause,
  } = {}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
  }
}

function parseBaseUrl(baseUrl) {
  if (typeof baseUrl !== "string" || !/^https?:\/\//i.test(baseUrl)
      || baseUrl.includes("?") || baseUrl.includes("#")) {
    throw new TypeError("Базовый адрес должен быть абсолютным HTTP(S)-URL без query и hash.");
  }
  return new URL(baseUrl);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object"
    && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

export function buildUrl(baseUrl, path, query = {}) {
  const url = parseBaseUrl(baseUrl);
  const relativePath = typeof path === "string" ? path.trim().replace(/^\/+|\/+$/g, "") : "";
  if (!relativePath || /[?#\\]/.test(relativePath) || /^[a-z][a-z\d+.-]*:/i.test(relativePath)
      || relativePath.split("/").some(part => /^(?:\.|%2e){1,2}$/i.test(part))) {
    throw new TypeError("Нужен непустой относительный путь без query и hash.");
  }
  if (!isPlainObject(query)) throw new TypeError("Параметры запроса должны быть объектом.");

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/${relativePath}`;
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.append(key, String(value));
    }
  }
  return url.href;
}

function checkTimeout(value) {
  if (!Number.isInteger(value) || value <= 0 || value > 2_147_483_647) {
    throw new TypeError("Тайм-аут должен быть положительным целым числом миллисекунд.");
  }
}

function isJson(response) {
  const mime = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  return mime === "application/json" || mime?.endsWith("+json");
}

const METHODS = new Set(["GET", "POST", "PATCH", "DELETE"]);

export function createApiClient({
  baseUrl,
  fetchFn = globalThis.fetch,
  timeoutMs = 3000,
} = {}) {
  const normalizedBase = parseBaseUrl(baseUrl).href;
  if (typeof fetchFn !== "function") throw new TypeError("fetchFn должен быть функцией.");
  checkTimeout(timeoutMs);

  async function requestJson(path, { method = "GET", query, body, signal, timeoutMs: requestTimeout = timeoutMs } = {}) {
    const normalizedMethod = typeof method === "string" ? method.toUpperCase() : "";
    if (!METHODS.has(normalizedMethod)) throw new TypeError("Метод запроса не поддерживается.");
    if (normalizedMethod === "GET" && body !== undefined) throw new TypeError("GET не передаёт тело запроса.");

    const headers = { Accept: "application/json" };
    const options = { method: normalizedMethod, headers };
    if (body !== undefined) {
      options.body = JSON.stringify(body);
      if (options.body === undefined) throw new TypeError("Тело должно быть представимо в JSON.");
      headers["Content-Type"] = "application/json";
    }

    const url = buildUrl(normalizedBase, path, query);
    checkTimeout(requestTimeout);
    if (signal !== undefined && !(signal instanceof AbortSignal)) {
      throw new TypeError("signal должен быть AbortSignal.");
    }

    const deadline = AbortSignal.timeout(requestTimeout);
    const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    const abortedError = (cause) => {
      const timedOut = deadline.aborted && requestSignal.reason === deadline.reason;
      return new ApiError(timedOut ? "Истекло время ожидания ответа." : "Запрос отменён.", {
        kind: timedOut ? "timeout" : "aborted", url, cause,
      });
    };

    let response;
    try {
      requestSignal.throwIfAborted();
      response = await fetchFn(url, { ...options, signal: requestSignal });
      requestSignal.throwIfAborted();
    } catch (cause) {
      if (requestSignal.aborted) throw abortedError(cause);
      throw new ApiError("Не удалось связаться с сервером.", { kind: "network", url, cause });
    }
    if (!(response instanceof Response)) {
      throw new ApiError("Клиент ожидал объект Response.", { kind: "invalid-response", url });
    }

    if (!response.ok) {
      let errorData;
      if (isJson(response)) {
        try {
          errorData = (await response.json())?.error;
        } catch (cause) {
          if (requestSignal.aborted) throw abortedError(cause);
        }
      }
      if (requestSignal.aborted) throw abortedError(requestSignal.reason);
      throw new ApiError(typeof errorData?.message === "string" && errorData.message
        ? errorData.message : `Сервер вернул HTTP ${response.status}.`, {
        kind: "http", status: response.status, url,
        code: typeof errorData?.code === "string" ? errorData.code : null,
        details: errorData?.details ?? null,
      });
    }
    if (response.status === 204) return null;
    if (!isJson(response)) {
      throw new ApiError("Ожидался JSON в ответе.", { kind: "invalid-response", url });
    }

    try {
      const payload = await response.json();
      requestSignal.throwIfAborted();
      return payload;
    } catch (cause) {
      if (requestSignal.aborted) throw abortedError(cause);
      throw new ApiError("Ответ содержит повреждённый JSON.", { kind: "invalid-response", url, cause });
    }
  }

  return { requestJson };
}
