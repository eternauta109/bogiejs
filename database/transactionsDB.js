const { Level } = require('level')
const path = require('path')
const fs = require('fs').promises
const fsConstants = require('fs').constants

const { app } = require('electron')

const dbName = 'transactions'
const isBuild = process.env.NODE_ENV === 'transactionsion'
const dbPath = path.join(isBuild ? __dirname : app.getAppPath(), `../db/${dbName}`)
// cartella degli archivi: accanto alla cartella db (es. resources/archivio)
const archiveRoot = path.join(dbPath, '..', '..', 'archivio')

let db

// Le operazioni sul DB vengono eseguite una alla volta: ogni funzione apre e chiude
// il DB, e due aperture contemporanee fallirebbero per il LOCK di LevelDB.
let queue = Promise.resolve()
function runExclusive(fn) {
  const run = queue.then(fn, fn)
  queue = run.catch(() => {})
  return run
}

// I valori sono salvati come stringa JSON dentro un DB con valueEncoding json
function parseValue(value) {
  return typeof value === 'string' ? JSON.parse(value) : value
}

// Inizio della "giornata di cassa" (06:00 UTC), coerente con getTransactionsByDate
function startOfBusinessDay(selectedDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(selectedDate))) {
    throw new Error(`Data non valida: ${selectedDate}`)
  }
  return new Date(`${selectedDate}T06:00:00.000Z`)
}

async function createDbTransactions() {
  try {
    await fs.access(dbPath, fsConstants.F_OK)
    console.log(`db ${dbName} gia esistente`)
  } catch (err) {
    console.log(`db ${dbName} non esistente, lo creo:`)
    try {
      await runExclusive(async () => {
        await connect()
        await close()
      })
      console.log('transactions db creato con successo')
    } catch (error) {
      console.error(`errore in fase di creazione db ${dbName}:`, error)
      throw error
    }
  }
  return dbPath
}

function getAllTransactions() {
  return runExclusive(async () => {
    const allTransactions = []
    await connect()
    try {
      for await (const [key, value] of db.iterator()) {
        if (key !== 'transactionCounter') {
          allTransactions.push(parseValue(value))
        }
      }
    } catch (error) {
      console.error('Error fetching all transactions:', error)
      throw error
    } finally {
      await close()
    }
    return allTransactions
  })
}

function getTransactionsByDate(selectedDate) {
  // Calcola l'inizio della giornata in UTC alle 6:00 AM
  const startOfDay = new Date(`${selectedDate}T06:00:00.000Z`)

  // Calcola la fine della giornata successiva in UTC alle 3:00 AM
  const endOfNextDay = new Date(`${selectedDate}T03:00:00.000Z`)
  endOfNextDay.setUTCDate(endOfNextDay.getUTCDate() + 1) // Aggiungi un giorno

  return runExclusive(async () => {
    const filteredTransactions = []
    await connect()
    try {
      for await (const [key, value] of db.iterator()) {
        if (key !== 'transactionCounter') {
          const transaction = parseValue(value)
          const transactionDate = new Date(transaction.transactionDate)

          // Filtra le transazioni che si trovano nel range temporale specificato in UTC
          if (transactionDate >= startOfDay && transactionDate <= endOfNextDay) {
            filteredTransactions.push(transaction)
          }
        }
      }
    } catch (error) {
      console.error('Errore durante il recupero delle transazioni per data:', error)
      throw error
    } finally {
      await close()
    }
    return filteredTransactions
  })
}

async function eventExists(key) {
  try {
    const value = await db.get(key)
    return value !== undefined
  } catch (error) {
    return false
  }
}

function insertTransaction(transactions) {
  return runExclusive(async () => {
    await connect()
    try {
      for (const transaction of transactions) {
        if (!(await eventExists(transaction.salesId))) {
          await db.put(transaction.salesId, JSON.stringify(transaction))
        } else {
          console.log('La transazione esiste già', transaction.salesId)
        }
      }
    } catch (error) {
      console.error('Errore durante l’inserimento delle transazioni:', error)
      throw error
    } finally {
      await close()
    }
  })
}

function deleteTransaction(transactionId) {
  return runExclusive(async () => {
    await connect()
    try {
      for await (const [key, value] of db.iterator()) {
        if (key === 'transactionCounter') continue
        const transaction = parseValue(value)
        if (transaction.transactionId === transactionId) {
          await db.del(key)
        }
      }
      console.log(`Transazioni con transactionId ${transactionId} eliminate.`)
    } catch (error) {
      console.error('Error deleting transactions:', error)
      throw error
    } finally {
      await close()
    }
  })
}

// ---------------------------------------------------------------------------
// ARCHIVIAZIONE
// ---------------------------------------------------------------------------

// Legge (a DB già aperto) le transazioni con data precedente al limite
async function collectBefore(cutoff) {
  const found = []
  for await (const [key, value] of db.iterator()) {
    if (key === 'transactionCounter') continue
    const transaction = parseValue(value)
    const date = new Date(transaction.transactionDate)
    if (!isNaN(date) && date < cutoff) {
      found.push({ key, transaction })
    }
  }
  return found
}

// Anteprima: quante transazioni verrebbero archiviate prima di questa data
function previewArchive(beforeDate) {
  const cutoff = startOfBusinessDay(beforeDate)
  return runExclusive(async () => {
    await connect()
    try {
      const found = await collectBefore(cutoff)
      let total = 0
      let first = null
      let last = null
      for (const { transaction } of found) {
        total += Number(transaction.prezzo) || 0
        const d = transaction.transactionDate
        if (!first || d < first) first = d
        if (!last || d > last) last = d
      }
      return { count: found.length, total: Math.round(total * 100) / 100, first, last }
    } finally {
      await close()
    }
  })
}

function csvCell(value) {
  if (value === undefined || value === null) return ''
  const s = String(value)
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(transactions) {
  const columns = [
    ['cinema', 'cinema'],
    ['ID Transazione', 'transactionId'],
    ['ID Vendita', 'salesId'],
    ['Utente', 'user'],
    ['Prodotto', 'supplyName'],
    ['Categoria', 'category'],
    ['Prezzo (€)', 'prezzo'],
    ['Data Transazione', 'transactionDate'],
    ['Tipo Pagamento', 'paymentType'],
    ['Spettacolo', 'FEATURE'],
    ['Orario Show', 'SHOW_TIME'],
    ['Attendance', 'attendance']
  ]
  const lines = [columns.map(([header]) => csvCell(header)).join(';')]
  for (const t of transactions) {
    lines.push(
      columns
        .map(([, key]) => {
          let v = t[key]
          if (key === 'prezzo' && v !== undefined && v !== '') {
            v = Number(v).toFixed(2).replace('.', ',')
          } else if (key === 'transactionDate' && v) {
            v = new Date(v).toLocaleString('it-IT')
          }
          return csvCell(v)
        })
        .join(';')
    )
  }
  // BOM per far leggere correttamente gli accenti a Excel
  return '﻿' + lines.join('\r\n')
}

function timestamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

// Archivia e rimuove dal DB tutte le transazioni precedenti a beforeDate (YYYY-MM-DD).
// Ordine delle operazioni, si cancella solo se tutto il resto è andato a buon fine:
//   1. copia di sicurezza della cartella del DB transactions
//   2. export delle transazioni in JSON (completo) e CSV (per Excel)
//   3. verifica rileggendo il JSON scritto
//   4. cancellazione dal DB e compattazione
function archiveTransactionsBefore(beforeDate, archivedBy) {
  const cutoff = startOfBusinessDay(beforeDate)
  return runExclusive(async () => {
    const dir = path.join(archiveRoot, `${timestamp()}_prima-del-${beforeDate}`)
    await fs.mkdir(dir, { recursive: true })

    // 1. backup del DB a DB chiuso
    await fs.cp(dbPath, path.join(dir, 'backup-db-transactions'), { recursive: true })

    await connect()
    try {
      const found = await collectBefore(cutoff)
      if (found.length === 0) {
        await fs.rm(dir, { recursive: true, force: true })
        return { count: 0, archivePath: null }
      }

      const transactions = found.map((f) => f.transaction)

      // 2. export
      const jsonPath = path.join(dir, 'transazioni.json')
      const info = {
        archiviatoDa: archivedBy?.userName || null,
        ruolo: archivedBy?.role || null,
        archiviatoIl: new Date().toISOString(),
        primaDel: beforeDate,
        numeroTransazioni: transactions.length,
        transazioni: transactions
      }
      await fs.writeFile(jsonPath, JSON.stringify(info, null, 2), 'utf8')
      await fs.writeFile(path.join(dir, 'transazioni.csv'), toCsv(transactions), 'utf8')

      // 3. verifica
      const reread = JSON.parse(await fs.readFile(jsonPath, 'utf8'))
      if (!Array.isArray(reread.transazioni) || reread.transazioni.length !== found.length) {
        throw new Error('Verifica dell’archivio fallita: nessuna transazione è stata cancellata')
      }

      // 4. cancellazione in un'unica operazione atomica
      await db.batch(found.map(({ key }) => ({ type: 'del', key })))

      // compattazione: libera davvero lo spazio su disco
      if (typeof db.compactRange === 'function') {
        const keys = found.map((f) => f.key).sort()
        await db.compactRange(keys[0], keys[keys.length - 1])
      }

      return { count: found.length, archivePath: dir }
    } finally {
      await close()
    }
  })
}

function getArchiveRoot() {
  return archiveRoot
}

function connect() {
  return new Promise((resolve, reject) => {
    db = new Level(dbPath, { valueEncoding: 'json' })
    db.open((err) => {
      if (err) {
        reject(err)
      } else {
        resolve()
      }
    })
  })
}

function close() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        reject(err)
      } else {
        resolve()
      }
    })
  })
}

module.exports = {
  insertTransaction,
  getTransactionsByDate,
  createDbTransactions,
  getAllTransactions,
  deleteTransaction,
  previewArchive,
  archiveTransactionsBefore,
  getArchiveRoot
}
