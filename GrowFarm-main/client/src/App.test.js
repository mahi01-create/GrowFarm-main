import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import SignUp from './components/Authentication/signup_component';

test('renders GrowFarm app with login screen', () => {
  render(<App />);
  const heading = screen.getByRole('heading', { name: /sign in/i });
  expect(heading).toBeInTheDocument();
});

test('shows popup and red borders on missing required signup fields', () => {
  const { container } = render(<SignUp />);
  fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

  expect(screen.getByText(/required details missing/i)).toBeInTheDocument();
  expect(container.querySelector('input[name="Name"]')).toHaveClass('field-error');
  expect(container.querySelector('select[name="Gender"]')).toHaveClass('field-error');
  expect(container.querySelector('input[name="Mobilenum"]')).toHaveClass('field-error');
  expect(container.querySelector('input[name="Password"]')).toHaveClass('field-error');

  // Typing clears the field error immediately
  fireEvent.change(container.querySelector('input[name="Name"]'), {
    target: { value: 'Ramesh Patel' },
  });
  expect(container.querySelector('input[name="Name"]')).not.toHaveClass('field-error');
});
