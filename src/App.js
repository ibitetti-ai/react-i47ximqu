import React, { useState, useEffect, useMemo } from 'react';
import { 
  Upload, 
  Search, 
  FileSpreadsheet, 
  ChevronLeft, 
  ChevronRight, 
  Filter,
  Package,
  Layers,
  History,
  ClipboardList,
  X
} from 'lucide-react';

const sampleCSVData = `Material;Texto breve material;Linea;Sublinea;Rubro;Subrubro;Presentación;PM;OV - Sucursales (todas);Venta ult 30d;% Var PM 30d;Stock disponible;Días de cobertura s/ venta ult 30d;Días cobertura s/PM;Prog pendiente sem en curso;Programa proyectado;Días de programa s/ venta ult 30d;Días de programa s/ PM actual;Estado anterior;Estado Actual;Estado nuevo descripcion;Código de SAP;Status Mat. todos los centro;StatMat todas CadDis;Descripción;Texto mensaje;Próximo envasamiento;Código;Responsable - Descripción;Motivo Actual;Cód insumo;Insumo;Estado de insumo
80501;AZUCAR BLUE CATERING 800/6,25G;PRODUCTOS FUERA DEL HOGAR;AZUCAR;AZUCAR 3ROS;SOBRE;CAJA 800/6,2;350;1;1930;451;0;0;0;0;0;0;0;M2O;M2O;M2O;;;;;;;;;;;;
80510;AZUCAR CL BROWNIE 800 SB;PRODUCTOS FUERA DEL HOGAR;AZUCAR;AZUCAR 3ROS;SOBRE;CAJA 800/6,2;52;1;15;-71;0;0;0;0;0;0;0;M2O;M2O;M2O;;;;;;;;;;;;
26082;YERBA LITORAL SS ST E-25/3G;YERBA;YERBA SIN SOBREENVOLTURA;YERBA MATE LITORAL SIN SOBREENVOLTURA;SAQUITO SIN SOBREENVOLTURA;ESTUCHE 25 SAQ.;40307;19;35422;-12;23389;16;14;4155;10320;10;9;Habilitado;Habilitado;Habilitado;;;;;;;;;;;;
62835;YERBA MATE LS EQUILIBRIO 500g;YERBA;COMPUESTAS;YERBA MATE NERVIOSOS LS;PAQUETE YERBA;PAQUETE 500 GR.;696;16;449;-35;3639;195;125;0;0;0;0;Habilitado;Habilitado;Habilitado;;;;;;;;;;;;
62820;YERBA MATE LS JENGIBRE 500g;YERBA;COMPUESTAS;YM JGB LS;PAQ YERBA;PAQ 500G;1200;10;500;-10;2000;100;80;0;0;0;0;Habilitado;Habilitado;Habilitado;;;;;;;;;;;;`;

export default function App() {
  const [data, setData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [fileName, setFileName] = useState('Datos de Muestra');
  
  // Estados de filtrado
  const [selectedStatuses, setSelectedStatuses] = useState([]); // Para selección múltiple desde cuadros
  const [filterStatusActual, setFilterStatusActual] = useState('Todos');
  const [filterStatusAnterior, setFilterStatusAnterior] = useState('Todos');
  const [filterStatusNuevo, setFilterStatusNuevo] = useState('Todos');
  const [filterLine, setFilterLine] = useState('Todas');

  const rowsPerPage = 12;

  const excludedColumns = [
    'Status Mat. todos los centro',
    'StatMat todas CadDis',
    'Descripción',
    'Texto mensaje'
  ];

  const parseCSV = (text) => {
    try {
      const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
      if (lines.length === 0) return { headers: [], rows: [] };
      
      const parsedHeaders = lines[0].split(';').map(h => h.trim());
      const parsedRows = lines.slice(1).map((line, index) => {
        const values = line.split(';');
        const rowObject = { _id: index };
        parsedHeaders.forEach((header, i) => {
          rowObject[header] = values[i] ? values[i].trim() : '';
        });
        return rowObject;
      });
      return { headers: parsedHeaders, rows: parsedRows };
    } catch (err) {
      return { headers: [], rows: [] };
    }
  };

  useEffect(() => {
    const { headers: initialHeaders, rows: initialRows } = parseCSV(sampleCSVData);
    setHeaders(initialHeaders);
    setData(initialRows);
  }, []);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        const { headers: newHeaders, rows: newRows } = parseCSV(text);
        if (newHeaders.length > 0) {
          setHeaders(newHeaders);
          setData(newRows);
          setCurrentPage(1);
          setSearchTerm('');
          setSelectedStatuses([]);
        }
      };
      reader.readAsText(file, 'ISO-8859-1');
    }
  };

  const visibleHeaders = useMemo(() => {
    return headers.filter(h => !excludedColumns.includes(h));
  }, [headers]);

  const filteredData = useMemo(() => {
    return data.filter(row => {
      const matchesSearch = !searchTerm || Object.values(row).some(v => String(v).toLowerCase().includes(searchTerm.toLowerCase()));
      
      // Filtrado por selección múltiple de cuadros (aplica a Estado nuevo descripcion)
      const matchesQuickFilter = selectedStatuses.length === 0 || selectedStatuses.includes(row['Estado nuevo descripcion']);
      
      const matchesActual = filterStatusActual === 'Todos' || row['Estado Actual'] === filterStatusActual;
      const matchesAnterior = filterStatusAnterior === 'Todos' || row['Estado anterior'] === filterStatusAnterior;
      const matchesNuevo = filterStatusNuevo === 'Todos' || row['Estado nuevo descripcion'] === filterStatusNuevo;
      const matchesLine = filterLine === 'Todas' || row['Linea'] === filterLine;
      
      return matchesSearch && matchesQuickFilter && matchesActual && matchesAnterior && matchesNuevo && matchesLine;
    });
  }, [data, searchTerm, selectedStatuses, filterStatusActual, filterStatusAnterior, filterStatusNuevo, filterLine]);

  // Recuento dinámico basado en "Estado nuevo descripcion"
  const dynamicStats = useMemo(() => {
    const counts = {};
    data.forEach(row => {
      const status = row['Estado nuevo descripcion'];
      if (status && status.trim() !== '') {
        counts[status] = (counts[status] || 0) + 1;
      }
    });

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: getBadgeColor(name)
    })).sort((a, b) => b.value - a.value);
  }, [data]);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage) || 1;
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredData.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredData, currentPage]);

  const toggleStatusFilter = (status) => {
    setCurrentPage(1);
    setSelectedStatuses(prev => 
      prev.includes(status) 
        ? prev.filter(s => s !== status) 
        : [...prev, status]
    );
  };

  function getBadgeColor(status) {
    if (!status) return "text-slate-500 bg-slate-100 border-slate-200 shadow-slate-100";
    const s = status.toLowerCase();
    if (s.includes('suspendido')) return "text-red-600 bg-red-50 border-red-200 shadow-red-100";
    if (s.includes('cuotificado') || s.includes('restringido')) return "text-amber-600 bg-amber-50 border-amber-200 shadow-amber-100";
    if (s.includes('habilitado')) return "text-green-600 bg-green-50 border-green-200 shadow-green-100";
    if (s.includes('m2o') || s.includes('discontinuado')) return "text-blue-600 bg-blue-50 border-blue-200 shadow-blue-100";
    return "text-slate-500 bg-slate-100 border-slate-200 shadow-slate-100";
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-10">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-1.5 rounded-lg text-white">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h1 className="font-bold text-sm leading-tight">Gestión SAP</h1>
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">Materiales</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {selectedStatuses.length > 0 && (
              <button 
                onClick={() => setSelectedStatuses([])}
                className="text-[10px] font-bold text-red-500 hover:text-red-700 flex items-center gap-1 bg-red-50 px-2 py-1 rounded-md border border-red-100 transition-colors"
              >
                <X size={12} /> Limpiar Filtros
              </button>
            )}
            <input type="file" id="csv-upload" className="hidden" accept=".csv" onChange={handleFileUpload} />
            <label htmlFor="csv-upload" className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95">
              <Upload size={14} />
              Cargar CSV
            </label>
          </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto px-4 py-6">
        
        {/* Cuadros de Resumen más pequeños e interactivos */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Resumen por Estado Nuevo</h2>
            <span className="text-[10px] text-slate-400 font-medium italic">Clic para filtrar (selección múltiple)</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {/* Tarjeta Total */}
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm min-w-[120px] flex-1 max-w-[180px]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[9px] font-bold uppercase">Total</span>
                <Package size={12} className="text-slate-300" />
              </div>
              <div className="text-xl font-black text-slate-900">{data.length}</div>
            </div>

            {/* Tarjetas Dinámicas */}
            {dynamicStats.map((stat, i) => {
              const isActive = selectedStatuses.includes(stat.name);
              return (
                <button 
                  key={i} 
                  onClick={() => toggleStatusFilter(stat.name)}
                  className={`relative p-3 rounded-xl border transition-all text-left flex-1 min-w-[120px] max-w-[180px] group ${
                    isActive 
                    ? `${stat.color.split(' ')[2]} ${stat.color.split(' ')[1]} ring-2 ring-offset-1 ring-blue-400 shadow-md` 
                    : `bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow`
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[9px] font-bold uppercase truncate pr-2 ${isActive ? stat.color.split(' ')[0] : 'text-slate-400'}`}>
                      {stat.name}
                    </span>
                    <Layers size={12} className={isActive ? stat.color.split(' ')[0] : 'text-slate-300 group-hover:text-slate-400'} />
                  </div>
                  <div className="flex items-end justify-between">
                    <div className={`text-xl font-black ${isActive ? stat.color.split(' ')[0] : 'text-slate-900'}`}>
                      {stat.value}
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filtros Secundarios */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-6 p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text"
                placeholder="Buscar material..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-xs font-medium"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-[2]">
              {[
                { label: 'Estado Actual', val: filterStatusActual, set: setFilterStatusActual, key: 'Estado Actual' },
                { label: 'Estado Anterior', val: filterStatusAnterior, set: setFilterStatusAnterior, key: 'Estado anterior' },
                { label: 'Estado Nuevo', val: filterStatusNuevo, set: setFilterStatusNuevo, key: 'Estado nuevo descripcion' },
                { label: 'Línea', val: filterLine, set: setFilterLine, key: 'Linea' }
              ].map((f, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <select 
                    className="w-full bg-slate-50 border border-slate-200 px-2 py-2 rounded-lg text-[10px] font-bold outline-none cursor-pointer text-slate-600 focus:border-blue-400 transition-colors"
                    value={f.val}
                    onChange={(e) => { f.set(e.target.value); setCurrentPage(1); }}
                  >
                    <option value={f.label === 'Línea' ? 'Todas' : 'Todos'}>
                      {f.label}: {f.label === 'Línea' ? 'Todas' : 'Todos'}
                    </option>
                    {[...new Set(data.map(r => r[f.key]) )].filter(Boolean).map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200">
                  {visibleHeaders.map((h, i) => (
                    <th key={i} className="px-5 py-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px] sm:text-[12px]">
                {paginatedData.map((row) => (
                  <tr key={row._id} className="hover:bg-blue-50/30 transition-colors group">
                    {visibleHeaders.map((header, i) => {
                      const val = row[header];
                      
                      if (header.includes('Estado')) {
                        return (
                          <td key={i} className="px-5 py-3">
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter border ${getBadgeColor(val)}`}>
                              {val || '-'}
                            </span>
                          </td>
                        );
                      }

                      if (header === 'Material' || header === 'Código de SAP') {
                        return (
                          <td key={i} className="px-5 py-3 font-mono font-bold text-blue-600">
                            {val}
                          </td>
                        );
                      }

                      return (
                        <td key={i} className="px-5 py-3 text-slate-600 whitespace-nowrap max-w-[180px] truncate" title={val}>
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación compacta */}
          <div className="bg-slate-50/50 px-5 py-3 flex items-center justify-between border-t border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span className="text-slate-900">{filteredData.length}</span> Materiales encontrados
            </span>
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 shadow-sm transition-all">
                <ChevronLeft size={14} />
              </button>
              <div className="text-[10px] font-bold text-slate-600 min-w-[40px] text-center">
                {currentPage} / {totalPages}
              </div>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || totalPages === 0} className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 shadow-sm transition-all">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}