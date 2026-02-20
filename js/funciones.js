const app = Vue.createApp({
    data() {
        return {
            tituloPagina: "Sonic Character Explorer",
            nombre: "",
            personajes: [],
            detalle: null,
            error: "",
            cargando: false
        }
    },

    mounted() {
        const cache = localStorage.getItem('sonic_db');
        if (cache) {
            this.personajes = JSON.parse(cache);
        } else {
            this.cargarPersonajes();
        }
    },

    watch: { // busca primero los datos los vijila es un observador y los adrega al local lo hize con intension de que la api como es muy extensa los adrege automaticamente con el observador ve los resultados y los adrega
        personajes: {
            handler(nuevaLista) {
                localStorage.setItem('sonic_db', JSON.stringify(nuevaLista));
            },
            deep: true
        }
    },

    computed: {
        calcularProgreso() {
            if (this.personajes.length === 0) return 0;
            let p = (this.personajes.length / 50) * 100;
            return Math.min(Math.round(p), 100);
        }
    },

    methods: {
        esPersonajeReal(titulo) {
            //limitacion a algunas cosas de la api ya que son innecesarias y son demasiadas por eso quite cosas como comics series y asi y la limite
            const basura = ['Gallery', 'Film', 'Issue', 'Comic', 'Category:', 'File:', 'IDW', 'Sonic 4', 'Series', '/'];
            return !basura.some(b => titulo.includes(b)) && !titulo.includes(':');
        },

        async cargarPersonajes() {
            this.cargando = true;
            this.personajes = [];
            try {
                const url = `https://sonic.fandom.com/api.php?action=query&format=json&origin=*&list=categorymembers&cmtitle=Category:Characters&cmlimit=50`;
                const res = await axios.get(url);
                const lista = res.data.query.categorymembers.filter(p => this.esPersonajeReal(p.title));
                
                for (let p of lista) {
                    await this.traerData(p.title);
                }
            } catch (e) { this.error = "Error de conexión"; }
            finally { this.cargando = false; }
        },

        async buscarPersonajes() {
            if (!this.nombre.trim()) return this.cargarPersonajes();
            this.cargando = true;
            this.personajes = [];
            try {
                const url = `https://sonic.fandom.com/api.php?action=query&format=json&origin=*&list=search&srsearch=${encodeURIComponent(this.nombre)}&srlimit=40`;
                const res = await axios.get(url);
                const lista = res.data.query.search.filter(p => this.esPersonajeReal(p.title));

                for (let p of lista) {
                    await this.traerData(p.title);
                }
            } catch (e) { this.error = "Error en búsqueda"; }
            finally { this.cargando = false; }
        },

        async traerData(titulo) {
            try {
                const url = `https://sonic.fandom.com/api.php?action=query&format=json&origin=*&prop=pageimages|extracts&exintro&explaintext&exchars=150&titles=${encodeURIComponent(titulo)}&piprop=thumbnail&pithumbsize=300&redirects=1`;
                const res = await axios.get(url);
                const page = Object.values(res.data.query.pages)[0];
                
                if (page.thumbnail) {
                    this.personajes.push({
                        titulo: page.title,
                        imagen: page.thumbnail.source,
                        resumenCorto: page.extract || "Personaje icónico de la saga Sonic."
                    });
                }
            } catch (e) {}
        },

        async verDetalle(titulo) {
            this.cargando = true;
            try {
                // esta es la forma de validar errores de api con try y catch ya que al cargar la api algunos datos no me dejaban se bugeaban como obtener la informacion del personaje y implemente esta funcionn para que analise o verifique los errores los prueba y en caso de que halla los agarra y los marca eso para evitar colapsos y que la api no cargue
                const url = `https://sonic.fandom.com/api.php?action=query&format=json&origin=*&prop=extracts|pageimages&titles=${encodeURIComponent(titulo)}&explaintext=true&exintro=true&redirects=1&pithumbsize=500`;
                const res = await axios.get(url);
                const page = Object.values(res.data.query.pages)[0];
                
                this.detalle = {
                    titulo: page.title,
                    resumen: page.extract && page.extract.length > 10 ? page.extract : "Este personaje es una pieza clave en el universo de Sonic the Hedgehog. Para más detalles, consulta los archivos de G.U.N.",
                    imagen: page.thumbnail ? page.thumbnail.source : null
                };
            } catch (e) {
                this.error = "Error al obtener descripción.";
            } finally {
                this.cargando = false;
            }
        }
    }
});
app.mount("#app");