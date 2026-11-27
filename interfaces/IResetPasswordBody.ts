// ========== IResetPasswordBody

export interface IResetPasswordBody {
  token: string;
  password: string;
  repeatPassword: string;
}
