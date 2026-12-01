const log = (label) => console.log(label);

log("A: синхронный код");

setTimeout(() => {
  log("F: задача таймера");
}, 0);

Promise.resolve().then(() => {
  log("D: обработчик Promise");
});

async function demonstrateAwait() {
  log("B: начало async-функции");
  await null;
  log("E: продолжение после await");
}

demonstrateAwait();
log("C: конец синхронного кода");

// Дополнительный опыт: ставим G после того, как в очередь попали D и E.
if (process.argv.includes("--extra")) {
  Promise.resolve().then(() => log("G: ещё один обработчик Promise"));
}
