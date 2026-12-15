import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ConfigProvider } from './context/ConfigContext';
import { NotificationProvider } from './context/NotificationContext';
import { AppRoutes } from './routes/AppRoutes';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ConfigProvider>
          <NotificationProvider>
            <AppRoutes />
          </NotificationProvider>
        </ConfigProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
