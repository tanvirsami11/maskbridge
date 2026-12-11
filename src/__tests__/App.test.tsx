import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('MaskBridge UI workflows', () => {
  it('loads samples, applies custom keywords, handles invalid custom regex safely, and restores AI reply', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Load HR Email sample
    await user.click(screen.getByRole('button', { name: 'HR Email' }));
    const preview = screen.getByTestId('masked-preview');
    expect(preview.textContent).toContain('[EMAIL_1]');
    expect(preview.textContent).toContain('[CUSTOM_1]');
    expect(preview.textContent).not.toContain('hr-onboarding@northstar.example');

    // Invalid custom regex shows accessible error without crashing
    const regexInput = screen.getByLabelText(/Custom Regex Pattern/i);
    await user.click(regexInput);
    await user.paste('[unclosed(');
    expect(screen.getByRole('alert')).toHaveTextContent(/Regex error/i);
    await user.clear(regexInput);

    // Switch to Restore tab and paste AI response with tokens
    await user.click(screen.getByRole('tab', { name: /Restore/i }));
    const aiInput = screen.getByLabelText(/Paste AI assistant response/i);
    await user.click(aiInput);
    await user.paste('Please reply to [EMAIL_1] regarding [CUSTOM_1].');

    const restoredPreview = screen.getByTestId('restored-preview');
    expect(restoredPreview.textContent).toContain('hr-onboarding@northstar.example');
    expect(restoredPreview.textContent).toContain('Northstar Logistics');
  });

  it('allows excluding a false-positive match from the Mapping Drawer', async () => {
    const user = userEvent.setup();
    render(<App />);

    const textarea = screen.getByLabelText(/Original input text/i);
    await user.type(textarea, 'Send notes to alice@example.com');

    expect(screen.getByTestId('masked-preview').textContent).toContain('[EMAIL_1]');

    await user.click(screen.getByRole('button', { name: /Mapping Table/i }));
    const drawer = screen.getByRole('dialog', { name: /Active Mapping Dictionary/i });
    expect(within(drawer).getByText('alice@example.com')).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: /Exclude \[EMAIL_1\]/i }));
    await user.click(within(drawer).getByRole('button', { name: /Close mapping drawer/i }));

    expect(screen.getByTestId('masked-preview').textContent).toContain('alice@example.com');
    expect(screen.getByTestId('masked-preview').textContent).not.toContain('[EMAIL_1]');
  });

  it('opens and closes the privacy verification modal and clears session state', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /100% Local/i }));
    const dialog = screen.getByRole('dialog', { name: /Verify Zero-Upload Local Execution/i });
    expect(dialog).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Got it/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Invoice w/ IBAN' }));
    expect(screen.getByTestId('masked-preview').textContent).toContain('[IBAN_1]');

    await user.click(screen.getByRole('button', { name: /Clear Session/i }));
    expect((screen.getByLabelText(/Original input text/i) as HTMLTextAreaElement).value).toBe('');
  });

  it('loads Sample CRM CSV, adjusts column rule, and rejects binary/XLSX upload', async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<App />);

    await user.click(screen.getByRole('tab', { name: /CSV/i }));
    await user.click(screen.getByRole('button', { name: /Load Sample CRM CSV/i }));

    expect(screen.getByText('sample_crm.csv')).toBeInTheDocument();
    const emailSelect = screen.getByLabelText(/Rule for column email/i) as HTMLSelectElement;
    expect(emailSelect.value).toBe('token');

    await user.selectOptions(emailSelect, 'synthetic');
    expect(emailSelect.value).toBe('synthetic');
    expect(screen.getByText('user1@example.com')).toBeInTheDocument();

    // Reject binary ZIP/XLSX upload cleanly
    const csvInput = screen.getByLabelText(/Upload CSV file/i) as HTMLInputElement;
    const fakeXlsx = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], 'bad.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await user.upload(csvInput, fakeXlsx);
    expect(await screen.findByRole('alert')).toHaveTextContent(/xlsx/i);
  });
});
