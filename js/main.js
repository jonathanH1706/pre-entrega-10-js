// Simulador de stock para materiales pre-entrega-10

class Material {
    constructor(id, nombre, precio, stock) {
        this.id = id;
        this.nombre = nombre;
        this.precio = precio;
        this.stock = stock;
    }
}

const CLAVE_STORAGE = "depositoCentralMateriales";
const URL_DATA = "./data.json";

const datosGuardados = localStorage.getItem(CLAVE_STORAGE);
let materialesEnStock = datosGuardados !== null ? JSON.parse(datosGuardados) : (datosGuardados ?? []);

const formularioMaterial = document.querySelector("#form-material");
const inputNombre = document.querySelector("#input-nombre");
const inputPrecio = document.querySelector("#input-precio");
const inputStock = document.querySelector("#input-stock");
const inputBuscar = document.querySelector("#input-buscar");
const btnCargarMateriales = document.querySelector("#btn-cargar-materiales");
const contenedorMateriales = document.querySelector("#contenedor-materiales");
const mensajeFeedback = document.querySelector("#mensaje-feedback");

let estadoCargaActiva = false;

function mostrarFeedback(texto) {
    mensajeFeedback.textContent = texto;
}

function ocultarMensajeCarga() {
    if (estadoCargaActiva) {
        mensajeFeedback.textContent = "";
        estadoCargaActiva = false;
    }
}

function notificarUsuario(texto, tipo = "info") {
    let colorFondo = "#2563eb";
    if (tipo === "exito") {
        colorFondo = "#16a34a";
    } else if (tipo === "error") {
        colorFondo = "#dc2626";
    }

    if (typeof Toastify === "function") {
        Toastify({
            text: texto,
            duration: 3000,
            gravity: "top",
            position: "right",
            style: {
                background: colorFondo
            }
        }).showToast();
    }
}

function renderizarMateriales(lista) {
    contenedorMateriales.innerHTML = "";

    if (lista.length === 0) {
        contenedorMateriales.innerHTML = "<p>No hay materiales para mostrar.</p>";
        return;
    }

    lista.forEach((material) => {
        const { id, nombre, precio, stock } = material;
        const estadoStock = stock > 0 ? "Stock: " + stock : "Sin stock (0)";

        contenedorMateriales.innerHTML += `
            <div class="item-material">
                <div>
                    <h3>${nombre}</h3>
                    <p>Precio: $${precio} | ${estadoStock}</p>
                </div>
                <button type="button" class="btn-eliminar" data-id="${id}">Eliminar</button>
            </div>
        `;
    });
}

function guardarYSincronizar() {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(materialesEnStock));
    renderizarMateriales(materialesEnStock);
}

async function obtenerMaterialesDesdeJson(ruta = URL_DATA) {
    const respuesta = await fetch(ruta);
    if (!respuesta.ok) {
        throw new Error("No se pudo obtener el archivo de materiales");
    }
    const datos = await respuesta.json();
    return datos;
}

async function cargarMaterialesFetch(ruta = URL_DATA) {
    estadoCargaActiva = true;
    if (btnCargarMateriales) {
        btnCargarMateriales.disabled = true;
    }
    mostrarFeedback("Cargando materiales...");

    try {
        const materialesJson = await obtenerMaterialesDesdeJson(ruta);
        materialesEnStock = materialesJson.map(
            (item) => new Material(item.id, item.nombre, item.precio, item.stock)
        );
        localStorage.setItem(CLAVE_STORAGE, JSON.stringify(materialesEnStock));
        renderizarMateriales(materialesEnStock);
        notificarUsuario("Materiales cargados con exito", "exito");
    } catch (error) {
        notificarUsuario("No se pudo cargar los materiales, intenta de nuevo.", "error");
    } finally {
        ocultarMensajeCarga();
        if (btnCargarMateriales) {
            btnCargarMateriales.disabled = false;
        }
    }
}

setTimeout(() => {
    if (!estadoCargaActiva && mensajeFeedback.textContent === "") {
        mostrarFeedback("Recordatorio del deposito: revisa los materiales sin stock.");
    }
}, 3000);

if (materialesEnStock.length > 0) {
    renderizarMateriales(materialesEnStock);
}
cargarMaterialesFetch();

if (btnCargarMateriales) {
    btnCargarMateriales.addEventListener("click", () => {
        cargarMaterialesFetch();
    });
}

formularioMaterial.addEventListener("submit", (event) => {
    event.preventDefault();

    const nombre = inputNombre.value;
    const precio = Number(inputPrecio.value);
    const stock = Number(inputStock.value);

    if (nombre === "" || inputPrecio.value === "" || inputStock.value === "") {
        mostrarFeedback("Completa nombre, precio y stock para agregar un material.");
        notificarUsuario("Completa todos los campos del material.", "error");
        return;
    }

    if (isNaN(precio) || isNaN(stock) || precio < 0 || stock < 0) {
        mostrarFeedback("Ingresa valores numericos validos (mayores o iguales a 0).");
        notificarUsuario("Ingresa precios y stock validos.", "error");
        return;
    }

    let maxId = 0;
    materialesEnStock.forEach((material) => {
        if (material.id > maxId) {
            maxId = material.id;
        }
    });

    const nuevoMaterial = new Material(maxId + 1, nombre, precio, stock);
    materialesEnStock.push(nuevoMaterial);

    guardarYSincronizar();
    mostrarFeedback("Se agrego el material \"" + nombre + "\" a la lista.");
    notificarUsuario("Material agregado: " + nombre, "exito");

    inputNombre.value = "";
    inputPrecio.value = "";
    inputStock.value = "";
});

inputBuscar.addEventListener("input", () => {
    const textoBuscado = inputBuscar.value?.toLowerCase() ?? "";
    const filtrados = materialesEnStock.filter((material) =>
        material.nombre?.toLowerCase().includes(textoBuscado)
    );
    renderizarMateriales(filtrados);
});

contenedorMateriales.addEventListener("click", (event) => {
    if (event.target.classList.contains("btn-eliminar")) {
        const idEliminar = Number(event.target.dataset.id);
        materialesEnStock = materialesEnStock.filter((material) => material.id !== idEliminar);

        guardarYSincronizar();
        mostrarFeedback("Material eliminado de la lista.");
        notificarUsuario("Material eliminado.", "info");
    }
});