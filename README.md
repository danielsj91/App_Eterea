# APP_Eterea

App di prenotazione per il salone **Eterea**.

| Cartella | Cosa contiene |
|---|---|
| `android-cliente/` | App Android per le clienti (Capacitor). Il codice dell'app è in `android-cliente/www/`. |
| `prototipo/` | Prototipo web originale: app cliente e pannello di gestione del salone affiancati. |

## Scaricare l'APK

A ogni modifica su `main`, GitHub Actions compila l'app e pubblica `Eterea.apk` nella release
**ultima-versione** (pagina *Releases* della repository). Sul telefono: scarica il file, aprilo e
consenti l'installazione da origini sconosciute quando Android lo chiede.

## Compilare in locale

Servono Node.js 24, JDK 21 e Android SDK (o Android Studio).

```bash
cd android-cliente
npm ci
npx cap sync android
npx cap open android   # apre Android Studio
# oppure: cd android && ./gradlew assembleDebug
```

## Limiti attuali

- I dati restano sul telefono: le prenotazioni non arrivano ancora al pannello del salone.
  Serve un backend condiviso; nel codice tutto passa dall'oggetto `store` in `www/app.js`.
- L'APK è una build di debug, adatta a provarla. Per il Play Store serve una build firmata.
