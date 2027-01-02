import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Modal from '../src/components/common/Modal.jsx';

// Parent re-renders (fresh inline onClose identity) on every keystroke,
// exactly like the Admin staff/food/coupon modals do.
function Harness() {
  const [open, setOpen] = useState(true);
  const [value, setValue] = useState('');
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add staff">
        <label htmlFor="modal-test-input">Full name</label>
        <input
          id="modal-test-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </Modal>
    </>
  );
}

afterEach(() => {
  cleanup();
});

describe('Modal focus behaviour', () => {
  it('focuses the panel on initial open', () => {
    render(<Harness />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });

  it('keeps input focus while typing (inline onClose identity changes each render)', () => {
    render(<Harness />);
    const input = screen.getByLabelText('Full name');
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'A' } });
    // The bug re-ran the open effect here and stole focus to the panel.
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'Ada Lovelace' } });
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('Ada Lovelace');
  });

  it('Escape closes via the latest onClose and focus does not return to the panel', () => {
    render(<Harness />);
    const input = screen.getByLabelText('Full name');
    input.focus();
    fireEvent.change(input, { target: { value: 'x' } });

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).not.toBe(screen.queryByRole('dialog'));
  });
});
