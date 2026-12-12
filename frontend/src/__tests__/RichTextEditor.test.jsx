import { fireEvent, render, screen } from '@testing-library/react';
import RichTextEditor from '../components/RichTextEditor';

describe('RichTextEditor', () => {
  test('renders formatting toolbar and sanitizes initial HTML', () => {
    const handleChange = jest.fn();
    render(
      <RichTextEditor
        value='<p>Hello <strong>World</strong></p><script>alert("xss")</script>'
        onChange={handleChange}
      />
    );

    expect(screen.getByRole('toolbar', { name: /text formatting toolbar/i })).toBeInTheDocument();
    const textbox = screen.getByRole('textbox', { name: /note content editor/i });
    expect(textbox.innerHTML).toContain('<strong>World</strong>');
    expect(textbox.innerHTML).not.toContain('<script>');
  });

  test('executes formatting command and triggers onChange', () => {
    const handleChange = jest.fn();
    document.execCommand = jest.fn();

    render(<RichTextEditor value="<p>Draft</p>" onChange={handleChange} />);

    const boldButton = screen.getByRole('button', { name: /bold/i });
    fireEvent.mouseDown(boldButton);

    expect(document.execCommand).toHaveBeenCalledWith('bold', false, null);
    expect(handleChange).toHaveBeenCalled();
  });
});
