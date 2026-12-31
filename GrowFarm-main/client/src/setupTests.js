// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

jest.mock('socket.io-client', () => {
  const socket = {
    on: jest.fn(),
    off: jest.fn(() => socket),
    once: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
  };
  return {
    __esModule: true,
    default: () => socket,
    io: () => socket,
  };
});
