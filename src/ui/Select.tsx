import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './select.css';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: (string | SelectOption)[];
  ariaLabel: string;
  id?: string;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

const normalize = (option: string | SelectOption): SelectOption =>
  typeof option === 'string' ? { value: option, label: option } : option;

export default function Select({ value, onChange, options, ariaLabel, id, className = '', placeholder = 'Select…', disabled }: Props) {
  const list = options.map(normalize);
  const selected = list.find((option) => option.value === value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<{ left: number; top: number; width: number; above: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const listId = useId();

  const place = () => {
    const el = trigger.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(Math.max(r.width, 180), window.innerWidth - 16);
    const maxHeight = Math.min(280, window.innerHeight * 0.5);
    const below = window.innerHeight - r.bottom;
    const above = r.top < maxHeight + 8 && below < maxHeight + 8;
    const top = above ? Math.max(8, r.top - maxHeight - 6) : r.bottom + 6;
    setRect({ left: Math.min(Math.max(8, r.left), window.innerWidth - width - 8), top, width, above });
  };

  useEffect(() => {
    if (!open) return;
    place();
    const onDocDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (trigger.current?.contains(target) || menu.current?.contains(target)) return;
      setOpen(false);
    };
    const onScroll = () => place();
    document.addEventListener('pointerdown', onDocDown, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onDocDown, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (open) setActive(Math.max(0, list.findIndex((option) => option.value === value)));
  }, [open, value]);

  const choose = (option: SelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setOpen(false);
    trigger.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => {
        let next = index;
        for (let i = 0; i < list.length; i++) {
          next = (next + delta + list.length) % list.length;
          if (!list[next]?.disabled) break;
        }
        return next;
      });
    } else if (event.key === 'Home') {
      if (open) { event.preventDefault(); setActive(0); }
    } else if (event.key === 'End') {
      if (open) { event.preventDefault(); setActive(list.length - 1); }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) setOpen(true);
      else if (list[active]) choose(list[active]!);
    } else if (event.key === 'Escape') {
      if (open) { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className={`tf-select ${className}`}>
      <button
        ref={trigger}
        id={id}
        type="button"
        className="tf-select-trigger"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onKeyDown}
      >
        <span className={`tf-select-value ${selected ? '' : 'placeholder'}`}>{selected?.label ?? placeholder}</span>
        <svg className="tf-select-chevron" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && rect && createPortal(
        <div
          ref={menu}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="tf-select-menu"
          style={{ left: rect.left, top: rect.top, width: rect.width }}
        >
          {list.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              disabled={option.disabled}
              className={`tf-select-option ${option.value === value ? 'selected' : ''} ${index === active ? 'active' : ''}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option)}
            >
              <span className="tf-select-option-label">
                {option.label}
                {option.description && <small>{option.description}</small>}
              </span>
              {option.value === value && (
                <svg className="tf-select-check" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="m2.5 6.2 2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
