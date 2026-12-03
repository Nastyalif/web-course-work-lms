import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../features/auth/AuthContext';
import './AuthForm.scss';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate('/my/learning');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError ? submitError.problem.title : 'Сталася помилка входу.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-form">
      <h1>Вхід</h1>
      <form onSubmit={handleSubmit}>
        <div className="auth-form__field">
          <label htmlFor="login-email">Електронна пошта</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="auth-form__field">
          <label htmlFor="login-password">Пароль</label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && (
          <p className="auth-form__error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={isSubmitting}>
          Увійти
        </button>
      </form>
    </section>
  );
}
