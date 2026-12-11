// ipcHandlers/transactions.js
import { shell } from 'electron'
import { getCurrentUser, canArchive } from '../session'
const {
  insertTransaction,
  getAllTransactions,
  getTransactionsByDate,
  deleteTransaction,
  previewArchive,
  archiveTransactionsBefore,
  getArchiveRoot
} = require('../../database/transactionsDB')

function assertCanArchive() {
  if (!canArchive()) {
    throw new Error('Operazione consentita solo a manager, direttore (tm) e admin')
  }
}

// La data limite non può essere oltre la giornata di oggi:
// la giornata in corso non si archivia mai.
function assertValidCutoff(beforeDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(beforeDate))) {
    throw new Error('Data non valida')
  }
  const today = new Date()
  const p = (n) => String(n).padStart(2, '0')
  const todayStr = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`
  if (beforeDate > todayStr) {
    throw new Error('La data limite non può essere nel futuro')
  }
}

export function handleTransactionsIpc(ipcMain) {
  ipcMain.handle('addTransactionToDB', async (event, args) => {
    try {
      await insertTransaction(args)
    } catch (error) {
      console.error('Errore nel main process insertTransaction:', error)
      throw error // Rilancia l'errore per essere gestito nel preload
    }
  })

  ipcMain.handle('getTransactionsFromDB', async () => {
    try {
      return await getAllTransactions()
    } catch (error) {
      console.error('Errore nel main process getAllTransactions:', error)
      throw error
    }
  })

  ipcMain.handle('getTransactionsByDate', async (_, date) => {
    try {
      return await getTransactionsByDate(date)
    } catch (error) {
      console.error('Errore nel main process getTransactionsByDate:', error)
      throw error
    }
  })

  ipcMain.handle('deleteTransactionFromDB', async (_, args) => {
    try {
      return await deleteTransaction(args)
    } catch (error) {
      console.error('Errore nel main process deleteTransaction:', error)
      throw error
    }
  })

  // ARCHIVIAZIONE (solo admin, tm, manager)
  ipcMain.handle('previewArchiveTransactions', async (_, beforeDate) => {
    assertCanArchive()
    assertValidCutoff(beforeDate)
    return await previewArchive(beforeDate)
  })

  ipcMain.handle('archiveTransactions', async (_, beforeDate) => {
    assertCanArchive()
    assertValidCutoff(beforeDate)
    const user = getCurrentUser()
    const result = await archiveTransactionsBefore(beforeDate, user)
    console.log(
      `Archiviazione: ${result.count} transazioni prima del ${beforeDate} da ${user.userName} (${user.role})`
    )
    return result
  })

  ipcMain.handle('openArchiveFolder', async (_, folder) => {
    assertCanArchive()
    const root = getArchiveRoot()
    // apre solo cartelle dentro l'archivio
    const target = folder && String(folder).startsWith(root) ? folder : root
    const err = await shell.openPath(target)
    if (err) throw new Error(err)
  })
}
