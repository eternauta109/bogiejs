// Mette in fila le operazioni su uno stesso database LevelDB.
// Ogni modulo apre e chiude il DB a ogni operazione: se due operazioni
// partono insieme, la seconda trova il LOCK occupato e va in errore.
// Con la coda vengono eseguite una dopo l'altra.
function createQueue() {
  let tail = Promise.resolve()
  return function exclusive(fn) {
    return (...args) => {
      const run = tail.then(
        () => fn(...args),
        () => fn(...args)
      )
      tail = run.catch(() => {})
      return run
    }
  }
}

// Applica la coda a tutte le funzioni esportate da un modulo DB.
// Le chiamate interne tra funzioni dello stesso modulo restano dirette,
// quindi non si bloccano a vicenda.
function exclusiveExports(fns) {
  const exclusive = createQueue()
  const wrapped = {}
  for (const [name, fn] of Object.entries(fns)) {
    wrapped[name] = typeof fn === 'function' ? exclusive(fn) : fn
  }
  return wrapped
}

module.exports = { createQueue, exclusiveExports }
