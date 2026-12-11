import { useState } from 'react'
import { useSelector } from 'react-redux'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
  Typography
} from '@mui/material'

const ARCHIVE_ROLES = ['admin', 'tm', 'manager']

function todayString() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function formatDate(iso) {
  return iso ? new Date(iso).toLocaleString('it-IT') : '-'
}

function cleanError(error) {
  // gli errori IPC arrivano come "Error invoking remote method '...': Error: messaggio"
  return String(error?.message || error).replace(/^.*Error: /, '')
}

const ArchiveTransactions = () => {
  const user = useSelector((state) => state.managers.user)
  const [beforeDate, setBeforeDate] = useState('')
  const [preview, setPreview] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  if (!user || !ARCHIVE_ROLES.includes(user.role)) return null

  const onDateChange = (e) => {
    setBeforeDate(e.target.value)
    setPreview(null)
    setResult(null)
    setError(null)
  }

  const onPreview = async () => {
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      setPreview(await window.api.previewArchiveTransactions(beforeDate))
    } catch (err) {
      setError(cleanError(err))
    } finally {
      setBusy(false)
    }
  }

  const onArchive = async () => {
    setConfirmOpen(false)
    setBusy(true)
    setError(null)
    try {
      setResult(await window.api.archiveTransactions(beforeDate))
      setPreview(null)
    } catch (err) {
      setError(cleanError(err))
    } finally {
      setBusy(false)
    }
  }

  const onOpenFolder = async () => {
    try {
      await window.api.openArchiveFolder(result?.archivePath)
    } catch (err) {
      setError(cleanError(err))
    }
  }

  return (
    <Card variant="outlined" sx={{ mt: 4 }}>
      <CardContent>
        <Typography variant="h6" mb={1}>
          Archivia transazioni vecchie
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Le transazioni precedenti alla data scelta vengono salvate in un archivio (file CSV per
          Excel + copia completa) e poi tolte dal database. La giornata di oggi non si può
          archiviare.
        </Typography>

        <Stack direction="row" spacing={2} alignItems="center">
          <TextField
            type="date"
            label="Archivia tutto prima del"
            InputLabelProps={{ shrink: true }}
            inputProps={{ max: todayString() }}
            value={beforeDate}
            onChange={onDateChange}
            size="small"
          />
          <Button variant="outlined" disabled={!beforeDate || busy} onClick={onPreview}>
            Calcola
          </Button>
        </Stack>

        {preview && preview.count === 0 && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Nessuna transazione da archiviare prima di questa data.
          </Alert>
        )}

        {preview && preview.count > 0 && (
          <Alert
            severity="warning"
            sx={{ mt: 2 }}
            action={
              <Button color="inherit" disabled={busy} onClick={() => setConfirmOpen(true)}>
                Archivia
              </Button>
            }
          >
            {preview.count} transazioni (totale € {preview.total.toFixed(2).replace('.', ',')}) dal{' '}
            {formatDate(preview.first)} al {formatDate(preview.last)}.
          </Alert>
        )}

        {result && result.count > 0 && (
          <Alert
            severity="success"
            sx={{ mt: 2 }}
            action={
              <Button color="inherit" onClick={onOpenFolder}>
                Apri cartella
              </Button>
            }
          >
            Archiviate {result.count} transazioni in: {result.archivePath}
          </Alert>
        )}

        {result && result.count === 0 && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Nessuna transazione archiviata.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </CardContent>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Confermi l&apos;archiviazione?</DialogTitle>
        <DialogContentText sx={{ px: 3 }}>
          {preview?.count} transazioni precedenti al {beforeDate} verranno salvate
          nell&apos;archivio e tolte dal database. Non saranno più visibili nello storico
          dell&apos;app, ma restano nei file dell&apos;archivio.
        </DialogContentText>
        <DialogContent />
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Annulla</Button>
          <Button color="error" variant="contained" onClick={onArchive}>
            Archivia
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default ArchiveTransactions
