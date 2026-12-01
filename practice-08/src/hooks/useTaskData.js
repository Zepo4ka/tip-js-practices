import { useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState(() => ({ tasks: [], categories: [], meta: { total: 0 } }));
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);
  const writeController = useRef(null);
  const { q, completed, priority, categoryId } = filters;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      writeController.current?.abort();
      writeController.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setStatus('loading');
    setError(null);
    async function load() {
      try {
        const next = await api.loadInitialData({ q, completed, priority, categoryId }, { signal: controller.signal });
        if (!active) return;
        setSnapshot(next);
        setStatus('ready');
      } catch (failure) {
        if (!active || failure?.kind === 'aborted' || failure?.name === 'AbortError') return;
        setError(failure);
        setStatus('error');
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [api, q, completed, priority, categoryId, revision]);

  function refresh() {
    setRevision(value => value + 1);
  }

  async function mutate(operation) {
    if (!mounted.current || writeController.current) return false;
    const controller = new AbortController();
    writeController.current = controller;
    setPending(true);
    setMutationError(null);

    const isCurrent = () => mounted.current && writeController.current === controller;
    try {
      await operation({ signal: controller.signal });
      if (!isCurrent()) return false;
      refresh();
      return true;
    } catch (failure) {
      if (isCurrent()) setMutationError(failure);
      return false;
    } finally {
      if (isCurrent()) {
        writeController.current = null;
        setPending(false);
      }
    }
  }

  return {
    snapshot, status, error, mutationError, pending, refresh,
    saveTask: (id, value) => mutate(options => id === null
      ? api.createTask(value, options)
      : api.updateTask(id, value, options)),
    toggleTask: task => mutate(options => api.setTaskCompleted(task.id, !task.completed, options)),
    deleteTask: id => mutate(options => api.deleteTask(id, options)),
    resetData: () => mutate(options => api.resetDemoData(options)),
  };
}
