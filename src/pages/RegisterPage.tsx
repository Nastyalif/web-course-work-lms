import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../features/auth/AuthContext';
import './AuthForm.scss';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await register(email, password, fullName);
      navigate('/my/learning');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError ? submitError.problem.title : 'Сталася помилка реєстрації.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-form">
      <h1>Реєстрація</h1>
      <form onSubmit={handleSubmit}>
        <div className="auth-form__field">
          <label htmlFor="register-name">Повне ім'я</label>
          <input
            id="register-name"
            type="text"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </div>
        <div className="auth-form__field">
          <label htmlFor="register-email">Електронна пошта</label>
          <input
            id="register-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="auth-form__field">
          <label htmlFor="register-password">Пароль (мінімум 8 символів)</label>
          <input
            id="register-password"
            type="password"
            required
            minLength={8}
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
          Зареєструватися
        </button>
      </form>
    </section>
  );
}
