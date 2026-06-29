import { useEffect, useState } from "react";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import * as api from "../api/endpoints";

/**
 * Selector de paciente con buscador por nombre, apellidos o DNI.
 * Internamente devuelve el objeto paciente completo; el padre debe usar `value.id`.
 *
 * Props:
 *  - value: paciente seleccionado (objeto) o null
 *  - onChange: (paciente) => void
 *  - label, required, disabled (opcionales)
 */
export default function PacienteAutocomplete({ value, onChange, label = "Paciente", required, disabled }) {
  const [opciones, setOpciones] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    let activo = true;
    const buscar = async () => {
      setCargando(true);
      try {
        const { data } = await api.listarPacientes({ activo: true, buscar: inputValue || undefined, limit: 20 });
        if (activo) setOpciones(data);
      } finally {
        if (activo) setCargando(false);
      }
    };
    const timeout = setTimeout(buscar, 300); // debounce
    return () => {
      activo = false;
      clearTimeout(timeout);
    };
  }, [inputValue]);

  return (
    <Autocomplete
      options={opciones}
      value={value || null}
      onChange={(_, nuevoValor) => onChange(nuevoValor)}
      onInputChange={(_, nuevoInput) => setInputValue(nuevoInput)}
      getOptionLabel={(p) => (p ? `${p.nombre} ${p.apellidos} — DNI: ${p.dni}` : "")}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      loading={cargando}
      disabled={disabled}
      noOptionsText="No se encontraron pacientes"
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          margin="normal"
          placeholder="Buscar por nombre, apellidos o DNI..."
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {cargando ? <CircularProgress size={18} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
