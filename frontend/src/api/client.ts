import axios from 'axios'

// Backend adresi tek yerde tanımlı; diğer dosyalar sadece '/projects' gibi
// kısa yolları yazar, tam adresle uğraşmaz. Production build'de .env.production
// devreye girip adresi '/api' yapar, Nginx bunu backend'e proxy'ler.
const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5259/api'

export const apiClient = axios.create({
  baseURL,
})

// İstek backend'e gitmeden hemen önce araya girer: login sonrası
// localStorage'a kaydedilen token'ı otomatik olarak Authorization
// header'ına ekler, her çağrıda elle eklemek gerekmez.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Backend'den cevap geldikten sonra araya girer: 401 (token geçersiz/süresi
// dolmuş) gelirse eski token'ı temizler ve kullanıcıyı login'e yönlendirir.
// Giriş isteğinin 401'i hariç: o "şifre yanlış" demek. Orada da yönlendirirsek
// sayfa yeniden yükleniyor ve LoginPage'in hata mesajı hiç görünmüyor.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)
