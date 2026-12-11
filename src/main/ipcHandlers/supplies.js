// ipcHandlers/events.js
const { insertSupply, getAllSupplies, deleteSupply } = require('../../database/suppliesDB')

export function handleSuppliesIpc(ipcMain) {
  ipcMain.handle('addSupplyToDB', async (event, args) => {
    try {
      await insertSupply(args)
    } catch (error) {
      console.error('Errore nel main process insertSupplie:', error)
      throw error // Rilancia l'errore per essere gestito nel preload
    }
  })

  ipcMain.handle('getSuppliesFromDB', async () => {
    try {
      return await getAllSupplies()
    } catch (error) {
      console.error('Errore nel main process getAllSupplies:', error)
      throw error // Rilancia l'errore per essere gestito nel preload
    }
  })

  ipcMain.handle('deleteSupplyFromDB', async (_, args) => {
    try {
      return await deleteSupply(args)
    } catch (error) {
      console.error('Errore nel main process getAllSupplies:', error)
      throw error // Rilancia l'errore per essere gestito nel preload
    }
  })
}
