"use client";

import { useEffect, useState, type KeyboardEvent } from "react";

export function DestinationSearch({ label = "To", initialValue = "", placeholder = "e.g. Darjeeling", required = false }: { label?: string; initialValue?: string; placeholder?: string; required?: boolean }) {
  const [value, setValue] = useState(initialValue);
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (search.trim().length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/destinations?q=" + encodeURIComponent(search), { signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json() as { suggestions: string[] };
        if (!controller.signal.aborted) setSuggestions(data.suggestions);
      } catch {
        // The user can still submit a destination manually.
      }
    }, 280);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search]);

  function choose(name: string) {
    setValue(name);
    setSearch("");
    setSuggestions([]);
    setActive(-1);
  }

  const expanded = focused && suggestions.length > 0;
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setSearch("");
      setSuggestions([]);
      setActive(-1);
      return;
    }
    if (!expanded) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive(previous => event.key === "ArrowDown"
        ? (previous + 1) % suggestions.length
        : previous <= 0 ? suggestions.length - 1 : previous - 1);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(suggestions[active]);
    }
  }

  return (
    <div className="destination-search">
      <label htmlFor="destination">{label}</label>
      <input id="destination" name="to" placeholder={placeholder} required={required} minLength={2} maxLength={80}
        role="combobox" aria-required={required} aria-autocomplete="list" aria-expanded={expanded}
        aria-controls="destination-results" aria-activedescendant={expanded && active >= 0 ? "destination-" + active : undefined}
        autoComplete="off" value={value} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onChange={event => {
          const text = event.target.value;
          setValue(text);
          setSearch(text);
          setSuggestions([]);
          setActive(-1);
        }} onKeyDown={onKeyDown} />
      <ul id="destination-results" className="destination-results" role="listbox" hidden={!expanded}>
        {suggestions.map((name, index) => (
          <li key={name} id={"destination-" + index} role="option" aria-selected={index === active}
            onPointerDown={event => event.preventDefault()} onClick={() => choose(name)}>{name}</li>
        ))}
        {suggestions.length > 0 && <li className="destination-credit" role="presentation">Powered by Google Maps</li>}
      </ul>
    </div>
  );
}
