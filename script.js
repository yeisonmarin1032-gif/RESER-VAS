const STORAGE_KEY = "Rerva_de_Mesas";
const TOTAL_MESAS = 12;

function cargarReservas(){
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return [];
    try { return JSON.parse(s); }
    catch(e){ return []; }
}

function guardarReservas(list){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

let reservas = cargarReservas();

function idCorto(){
    return Date.now().toString(36).slice(-6);
}

function formatearFechaHora(iso){
    return new Date(iso).toLocaleString();
}

// ---------------- MESAS ----------------
function renderMesas(){
    const con = document.getElementById('tables');
    con.innerHTML = '';

    for(let i = 1; i <= TOTAL_MESAS; i++){
        const card = document.createElement('div');
        card.className = 'tableCard';

        const ahora = Date.now();
        const proxima = reservas
            .filter(r => r.table === i && new Date(r.datetime) >= ahora && r.status !== 'cancelada')
            .sort((a,b) => new Date(a.datetime) - new Date(b.datetime))[0];

        card.innerHTML = `
            <img src="mesass.jpg" alt="mesa ${i}">
            <div>Mesa ${i}</div>
            <div>${proxima ? formatearFechaHora(proxima.datetime) : 'Libre'}</div>
            <button class="btn table-btn" data-table="${i}">
                ${proxima ? 'liberar' : 'reservar'}
            </button>
        `;

        con.appendChild(card);
    }

    document.querySelectorAll('.table-btn').forEach(b =>{
        b.onclick = () =>{
            const mesa = parseInt(b.dataset.table);
            const ahora = Date.now();

            const proxima = reservas.find(r =>
                r.table === mesa &&
                new Date(r.datetime) >= ahora &&
                r.status !== 'cancelada'
            );

            if(!proxima){
                const nombre = prompt('Nombre del cliente:');
                if(!nombre) return;

                const fecha = prompt('Fecha YYYY-MM-DD');
                if(!fecha) return;

                const hora = prompt('Hora HH:MM');
                if(!hora) return;

                const iso = fecha + 'T' + hora;

                if(isNaN(new Date(iso))) return alert('Fecha inválida');

                reservas.push({
                    id: idCorto(),
                    name: nombre,
                    contact: '',
                    datetime: iso,
                    table: mesa,
                    status: 'reservada',
                    createdAt: new Date().toISOString()
                });

                guardarReservas(reservas);
                renderMesas();
                mostrarReporte();
                alert('Reserva creada');

            } else {
                if(!confirm(`¿Cancelar reserva de mesa ${mesa}?`)) return;

                reservas = reservas.map(r =>
                    r.id === proxima.id ? {...r, status:'cancelada'} : r
                );

                guardarReservas(reservas);
                renderMesas();
                mostrarReporte();
                alert('Reserva cancelada');
            }
        };
    });
}

// ---------------- FORMULARIO ----------------
function CrearReservaDesdeFormulario(e){
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const contact = document.getElementById('contact').value.trim();
    const datetime = document.getElementById('datetime').value;
    const table = parseInt(document.getElementById('table').value);

    if(!name || !datetime || !table) return alert('Faltan datos');

    reservas.push({
        id: idCorto(),
        name,
        contact,
        datetime,
        table,
        status: 'reservada',
        createdAt: new Date().toISOString()
    });

    guardarReservas(reservas);
    document.getElementById('formReservation').reset();
    renderMesas();
    mostrarReporte();
    alert('Reserva guardada');
}

// ---------------- REPORTE ----------------
function mostrarReporte(){
    const area = document.getElementById('reportArea');
    area.innerHTML = '';

    const from = document.getElementById('fromDate').value;
    const to = document.getElementById('toDate').value;

    let lista = reservas.slice();

    if(from) lista = lista.filter(r => new Date(r.datetime) >= new Date(from+'T00:00:00'));
    if(to) lista = lista.filter(r => new Date(r.datetime) <= new Date(to+'T23:59:59'));

    if(lista.length === 0){
        area.innerHTML = '<p>No hay reservas</p>';
        return;
    }

    lista.forEach(r=>{
        const div = document.createElement('div');
        div.className = 'report-card';

        div.innerHTML = `
            <strong>Mesa ${r.table}</strong><br>
            ${r.name}<br>
            ${formatearFechaHora(r.datetime)}<br>
            Estado: ${r.status}<br>
            <button class="btn btn-cancel" data-id="${r.id}">Cancelar</button>
        `;

        area.appendChild(div);
    });

    // botón cancelar
    area.querySelectorAll('.btn-cancel').forEach(b=>{
        b.onclick = ()=>{
            const id = b.getAttribute('data-id');

            if(!confirm('¿Cancelar esta reserva?')) return;

            reservas = reservas.map(r =>
                r.id === id ? {...r, status:'cancelada'} : r
            );

            guardarReservas(reservas);
            renderMesas();
            mostrarReporte();
            alert('Reserva cancelada');
        };
    });
}

// ---------------- CSV ----------------
function generarCSV(){
    if(reservas.length === 0) return '';

    const headers = ['Mesa','Cliente','Fecha','Estado'];
    const lines = [headers.join(',')];

    reservas.forEach(r=>{
        lines.push([
            r.table,
            r.name,
            new Date(r.datetime).toLocaleString(),
            r.status
        ].join(','));
    });

    return lines.join('\n');
}

function descargarCSV(csv, filename){
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);
}

function previsualizarCSV(){
    const csv = generarCSV();

    const preview = document.getElementById('csvPreview');
    const csvText = document.getElementById('csvText');
    const csvList = document.getElementById('csvList');

    csvList.innerHTML = '';

    if(!csv){
        csvText.textContent = 'No hay datos';
        preview.classList.remove('hidden');
        return;
    }

    const lines = csv.split('\n').slice(1);

    lines.forEach(l=>{
        const cols = l.split(',');

        const div = document.createElement('div');
        div.style.padding = '6px';
        div.style.borderBottom = '1px solid #ddd';

        div.innerHTML = `
            <strong>Mesa ${cols[0]}</strong> - ${cols[1]}
            <div style="font-size:12px;color:#666">${cols[2]}</div>
        `;

        csvList.appendChild(div);
    });

    csvText.textContent = csv;
    preview.classList.remove('hidden');

    document.getElementById('btnDownloadFromPreview').onclick = ()=>{
        descargarCSV(csv, 'reservas_preview.csv');
    };
}

// ---------------- INIT ----------------
document.addEventListener('DOMContentLoaded', ()=>{

    renderMesas();

    document.getElementById('btnShowReport').onclick = mostrarReporte;
    document.getElementById('btnPreviewCsv').onclick = previsualizarCSV;

    document.getElementById('btnExportCsv').onclick = ()=>{
        const csv = generarCSV();
        if(!csv) return alert('No hay datos');
        descargarCSV(csv, 'reservas.csv');
    };

    document.getElementById('btnClosePreview').onclick = ()=>{
        document.getElementById('csvPreview').classList.add('hidden');
    };

    document.getElementById('formReservation')
        .addEventListener('submit', CrearReservaDesdeFormulario);

    document.getElementById('clearBtn')
        .onclick = ()=> document.getElementById('formReservation').reset();
});