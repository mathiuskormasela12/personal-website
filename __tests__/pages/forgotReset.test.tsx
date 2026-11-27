import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/router';
import Swal from 'sweetalert2';
import Forgot from '../../pages/forgot';
import Services from '../../services';
import { renderWithStore } from '../test-utils';

jest.mock('next/router', () => ({ useRouter: jest.fn() }));
jest.mock('sweetalert2', () => ({
  __esModule: true,
  default: { fire: jest.fn() },
}));

const token = 'header.payload.signature';
const password = 'NewSecret#123';

const fillAndSubmit = async () => {
  await userEvent.type(
    screen.getByPlaceholderText('Type your new password...'),
    password,
  );
  await userEvent.type(
    screen.getByPlaceholderText('Repeat your new password...'),
    password,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
};

beforeEach(() => {
  jest.restoreAllMocks();
  (Swal.fire as jest.Mock).mockClear();
  (useRouter as jest.Mock).mockReturnValue({
    push: jest.fn(),
    pathname: '/forgot',
    query: { token },
  });
});

it('sends the token from the reset link with the new password', async () => {
  const resetPassword = jest
    .spyOn(Services, 'resetPassword')
    .mockResolvedValue({
      data: { message: 'The password has been updated' },
    } as never);
  renderWithStore(<Forgot />);

  await fillAndSubmit();

  expect(resetPassword).toHaveBeenCalledTimes(1);
  expect(resetPassword).toHaveBeenCalledWith({
    token,
    password,
    repeatPassword: password,
  });
  await waitFor(() =>
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Success',
        text: 'The password has been updated',
      }),
    ),
  );
});

it('works with a token that is not a readable JWT, because the API checks it', async () => {
  (useRouter as jest.Mock).mockReturnValue({
    push: jest.fn(),
    pathname: '/forgot',
    query: { token: 'not-a-jwt' },
  });
  const resetPassword = jest
    .spyOn(Services, 'resetPassword')
    .mockResolvedValue({ data: { message: 'ok' } } as never);
  renderWithStore(<Forgot />);

  await fillAndSubmit();

  expect(resetPassword).toHaveBeenCalledWith(
    expect.objectContaining({ token: 'not-a-jwt' }),
  );
});

it('shows the API message when the reset link is invalid or has expired', async () => {
  jest
    .spyOn(Services, 'resetPassword')
    .mockRejectedValue(new Error('The reset link is invalid or has expired'));
  renderWithStore(<Forgot />);

  await fillAndSubmit();

  await waitFor(() =>
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Failed',
        text: 'The reset link is invalid or has expired',
      }),
    ),
  );
  expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled();
});
