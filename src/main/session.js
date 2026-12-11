// Utente attualmente loggato, tenuto nel main process.
// Serve per controllare i permessi delle operazioni delicate lato main,
// senza fidarsi del ruolo che arriva dal renderer.
let currentUser = null

export function setCurrentUser(user) {
  currentUser = user && user.isAuth ? user : null
}

export function clearCurrentUser() {
  currentUser = null
}

export function getCurrentUser() {
  return currentUser
}

// Ruoli autorizzati ad archiviare (svuotare) le transazioni
export const ARCHIVE_ROLES = ['admin', 'tm', 'manager']

export function canArchive(user = currentUser) {
  return !!user && ARCHIVE_ROLES.includes(user.role)
}
