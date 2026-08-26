import { defineStore } from 'pinia'

export const useRfidStore = defineStore('rfid', {
    state: () => ({
        connected: false,
        lastUid: '',
        history: [],
        _port: null,
        _reader: null,
        _keepReading: false,
    }),

    actions: {
        // À appeler une seule fois, depuis n'importe quelle page (ex: page de connexion)
        async connectArduino() {
            try {
                this._port = await navigator.serial.requestPort()
                await this._port.open({ baudRate: 9600 })
                this.connected = true
                this._keepReading = true
                this._readLoop()
            } catch (err) {
                console.error('Connexion échouée :', err)
            }
        },

        async _readLoop() {
            const decoder = new TextDecoderStream()
            this._port.readable.pipeTo(decoder.writable)
            this._reader = decoder.readable.getReader()

            let buffer = ''

            while (this._keepReading) {
                const { value, done } = await this._reader.read()
                if (done) break

                buffer += value
                if (buffer.includes('\n')) {
                    const uid = buffer.trim()
                    if (uid) {
                        console.log('UID reçu :', uid)
                        this.lastUid = uid
                        this.history.unshift(uid)
                    }
                    buffer = ''
                }
            }
        },

        async disconnectArduino() {
            this._keepReading = false
            if (this._reader) {
                await this._reader.cancel().catch(() => {})
            }
            if (this._port) {
                await this._port.close().catch(() => {})
            }
            this.connected = false
        },
    },
})