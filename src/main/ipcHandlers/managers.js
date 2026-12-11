// ipcHandlers/managers.js
const {
  addNewUser,
  deleteThisManager,
  getAllManagers,
  getManagerByCredentials,
  deleteThisNotify
} = require('../../database/databaseManagersHandle')
import { setCurrentUser, clearCurrentUser } from '../session'

export function handleManagerIpc(ipcMain) {
  ipcMain.handle('logout', async () => {
    clearCurrentUser()
  })

  ipcMain.handle('addNewUser', async (event, args) => {
    try {
      return await addNewUser({ ...args })
    } catch (error) {
      console.error('main: addNewUser: error: ', error)
      throw error
    }
  })

  ipcMain.handle('deleteThisManager', async (event, args) => {
    try {
      return await deleteThisManager(args)
    } catch (error) {
      console.error('main: deleteThisManager: error: ', error)
      throw error
    }
  })

  ipcMain.handle('getUsersFromDB', async (event, args) => {
    try {
      return await getAllManagers(args)
    } catch (error) {
      console.error('main: getUsersFromDB: error: ', error)
      throw error
    }
  })

  ipcMain.handle('login', async (event, args) => {
    try {
      const returnManager = await getManagerByCredentials(args.userName, args.password)
      setCurrentUser(returnManager?.managerFound)
      return returnManager
    } catch (error) {
      console.error('main: login: error: ', error)
      throw error
    }
  })

  ipcMain.handle('deleteThisNotify', async (event, args) => {
    try {
      return await deleteThisNotify(args)
    } catch (error) {
      console.error('main: deleteThisNotify: error: ', error)
      throw error
    }
  })
}
