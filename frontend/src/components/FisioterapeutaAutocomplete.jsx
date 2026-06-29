import { useEffect, useState } from "react";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";
import * as api from "../api/endpoints";

/**
 * Selector de fisioterapeuta activo con buscador por nombre/apellidos.
 * Devuelve el objeto usuario completo; el padre debe usar `value.id`.
 */
export default function FisioterapeutaAutocomplete({ value, onChange, label = "Fisioterapeuta", required, disabled }) {
  const [opciones, setOpciones] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    let activo = true;
    const buscar = async () => {
      setCargando(true);
      try {
        const { data } = await api.listarUsuarios({ rol: "fisioterapeuta", activo: true, buscar: inputValue || undefined });
        if (activo) setOpciones(data);
      } finally {
        if (activo) setCargando(false);
      }
    };
    const timeout = setTimeout(buscar, 300);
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
      getOptionLabel={(u) => (u ? `${u.nombre} ${u.apellidos}` : "")}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      loading={cargando}
      disabled={disabled}
      noOptionsText="No se encontraron fisioterapeutas activos"
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required={required}
          margin="normal"
          placeholder="Buscar por nombre o apellidos..."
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
