// TELA DE LOGIN: pede e-mail e senha, confere no servidor e, se estiver certo, entra no sistema.
// Quase tudo aqui embaixo (ícones, cores, imagens) é só visual; a lógica está nas primeiras linhas.
// Imagens usadas ficam na pasta frontend/public (logo-suged.png...).
//
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login as apiLogin } from '../api/auth';
import { useAuth } from '../hooks/useAuth';
import DemoBanner from '../components/layout/DemoBanner';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  // Valores digitados, estado "carregando" e mensagem de erro.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Ao clicar em Entrar: envia e-mail/senha; se der certo guarda o login e vai para a página inicial.
  // Qualquer erro (senha errada, servidor fora do ar, bloqueio de CORS) mostra a mesma mensagem.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiLogin(email, password);
      login(res.data.user, res.data.token);
      navigate('/');
    } catch {
      setError('Email ou senha incorretos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen relative overflow-hidden flex flex-col" style={{ background: 'linear-gradient(135deg, #f3f0ea 0%, #d5ece7 45%, #aad8cf 100%)' }}>

      {/* Floating background icons */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Hexagon network - top left */}
        <div className="absolute top-16 left-8 w-16 h-16 rounded-full bg-blue-400/20 flex items-center justify-center">
          <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </div>
        {/* Touch/cursor icon */}
        <div className="absolute top-8 left-32 w-14 h-14 rounded-full bg-blue-300/25 flex items-center justify-center">
          <svg className="w-7 h-7 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
          </svg>
        </div>
        {/* Brain icon - left middle */}
        <div className="absolute top-1/3 left-6 w-16 h-16 rounded-full bg-blue-400/20 flex items-center justify-center">
          <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        {/* Search icon */}
        <div className="absolute top-1/2 left-14 w-12 h-12 rounded-full bg-blue-400/20 flex items-center justify-center">
          <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        {/* Cloud icon */}
        <div className="absolute bottom-1/3 left-8 w-14 h-14 rounded-full bg-blue-400/20 flex items-center justify-center">
          <svg className="w-7 h-7 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
          </svg>
        </div>
        {/* Graduation cap */}
        <div className="absolute bottom-1/4 left-20 w-16 h-16 rounded-full bg-blue-400/20 flex items-center justify-center">
          <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
          </svg>
        </div>
        {/* Small hexagons top area */}
        <div className="absolute top-24 left-48 opacity-20">
          <svg width="80" height="80" viewBox="0 0 80 80" className="text-blue-400" fill="currentColor">
            <polygon points="40,5 70,22.5 70,57.5 40,75 10,57.5 10,22.5" opacity="0.3"/>
            <polygon points="20,10 35,18 35,34 20,42 5,34 5,18" opacity="0.2"/>
            <polygon points="55,15 65,20 65,30 55,35 45,30 45,20" opacity="0.4"/>
          </svg>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-4 py-4">
        <div className="relative w-full max-w-5xl flex flex-col items-center justify-center">

          {/* Piauí map - right side decoration */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 hidden lg:block">
            <svg width="280" height="360" viewBox="0 0 280 360" fill="none">
              <defs>
                <pattern id="stripe-dots" width="4" height="4" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="white"/>
                </pattern>
              </defs>
              {/* Faixas onduladas (identidade visual) */}
              <g transform="translate(20 0) scale(1.05)">
                <path d="M160 33 L165 32 L170 30 L175 29 L180 28 L183 27 L184 37 L181 38 L176 39 L171 41 L166 42 L161 43Z" fill="url(#stripe-dots)"/>
                <path d="M138 59 L143 57 L148 55 L153 54 L158 52 L163 51 L168 49 L173 48 L178 47 L183 46 L187 45 L188 47 L184 56 L179 57 L174 58 L169 60 L164 61 L159 63 L154 64 L149 66 L144 68 L139 70Z" fill="url(#stripe-dots)"/>
                <path d="M130 83 L135 81 L140 78 L145 76 L150 75 L155 73 L160 71 L165 69 L170 68 L175 67 L180 66 L185 65 L190 64 L194 63 L195 74 L191 75 L186 75 L181 76 L176 77 L171 79 L166 80 L161 82 L156 84 L151 86 L146 88 L141 90 L136 92 L131 95Z" fill="url(#stripe-dots)"/>
                <path d="M134 101 L139 99 L144 97 L149 95 L154 92 L159 91 L164 89 L169 87 L174 86 L179 85 L184 84 L189 83 L194 83 L195 94 L190 95 L185 95 L180 96 L175 97 L170 99 L165 100 L160 102 L155 104 L150 106 L145 108 L140 111 L135 113Z" fill="url(#stripe-dots)"/>
                <path d="M123 136 L128 125 L133 122 L138 120 L143 117 L148 115 L153 113 L158 111 L163 109 L168 107 L173 106 L178 105 L183 104 L188 103 L193 103 L198 103 L199 103 L200 114 L199 115 L194 115 L189 115 L184 116 L179 116 L174 118 L169 119 L164 121 L159 123 L154 125 L149 127 L144 129 L139 132 L134 134 L129 137 L124 139Z" fill="url(#stripe-dots)"/>
                <path d="M98 164 L103 159 L108 156 L113 154 L118 151 L123 148 L128 145 L133 143 L138 140 L143 138 L148 135 L153 133 L158 131 L163 129 L168 127 L173 126 L178 125 L183 124 L188 123 L193 123 L195 123 L196 135 L194 135 L189 135 L184 136 L179 137 L174 138 L169 139 L164 141 L159 143 L154 145 L149 147 L144 150 L139 152 L134 155 L129 157 L124 160 L119 163 L114 166 L109 169 L104 172 L99 174Z" fill="url(#stripe-dots)"/>
                <path d="M35 207 L40 201 L45 201 L50 201 L55 200 L60 199 L65 198 L70 196 L75 194 L80 192 L85 190 L90 187 L95 185 L100 182 L105 180 L110 177 L115 174 L120 171 L125 169 L130 166 L135 163 L140 160 L145 158 L150 155 L155 153 L160 151 L165 150 L170 148 L175 146 L180 146 L185 145 L190 144 L195 144 L200 145 L201 157 L196 157 L191 157 L186 157 L181 158 L176 159 L171 160 L166 162 L161 163 L156 165 L151 168 L146 170 L141 172 L136 175 L131 178 L126 180 L121 183 L116 186 L111 189 L106 192 L101 194 L96 197 L91 199 L86 202 L81 204 L76 206 L71 208 L66 209 L61 211 L56 212 L51 213 L46 213 L41 213 L36 212Z" fill="url(#stripe-dots)"/>
                <path d="M22 230 L27 221 L32 222 L37 222 L42 222 L47 222 L52 221 L57 220 L62 219 L67 218 L72 216 L77 214 L82 212 L87 210 L92 207 L97 205 L102 202 L107 199 L112 197 L117 194 L122 191 L127 188 L132 185 L137 183 L142 180 L147 178 L152 176 L157 174 L162 172 L167 170 L172 169 L177 167 L182 167 L187 166 L192 166 L197 166 L202 167 L207 168 L211 169 L212 178 L208 180 L203 179 L198 178 L193 178 L188 178 L183 179 L178 179 L173 181 L168 182 L163 184 L158 186 L153 188 L148 190 L143 192 L138 195 L133 198 L128 200 L123 203 L118 206 L113 209 L108 211 L103 214 L98 216 L93 219 L88 221 L83 223 L78 225 L73 227 L68 229 L63 230 L58 231 L53 232 L48 233 L43 233 L38 233 L33 233 L28 233 L23 231Z" fill="url(#stripe-dots)"/>
                <path d="M25 249 L30 242 L35 243 L40 243 L45 242 L50 242 L55 241 L60 240 L65 238 L70 237 L75 235 L80 233 L85 231 L90 229 L95 227 L100 224 L105 221 L110 219 L115 216 L120 214 L125 211 L130 208 L135 206 L140 203 L145 201 L150 198 L155 196 L160 194 L165 192 L170 191 L175 189 L180 189 L185 188 L190 187 L195 188 L200 188 L205 189 L206 200 L201 201 L196 200 L191 200 L186 200 L181 201 L176 202 L171 203 L166 205 L161 207 L156 209 L151 211 L146 213 L141 215 L136 218 L131 220 L126 223 L121 226 L116 228 L111 231 L106 233 L101 236 L96 238 L91 240 L86 242 L81 244 L76 246 L71 248 L66 249 L61 251 L56 252 L51 253 L46 253 L41 254 L36 254 L31 254 L26 254Z" fill="url(#stripe-dots)"/>
                <path d="M24 272 L29 262 L34 262 L39 262 L44 262 L49 261 L54 260 L59 259 L64 258 L69 257 L74 255 L79 253 L84 251 L89 249 L94 247 L99 245 L104 242 L109 240 L114 237 L119 235 L124 232 L129 230 L134 227 L139 225 L144 223 L149 220 L154 218 L159 216 L164 214 L169 213 L174 211 L179 210 L184 210 L189 209 L194 209 L198 210 L199 213 L195 222 L190 222 L185 222 L180 223 L175 224 L170 226 L165 227 L160 229 L155 231 L150 233 L145 235 L140 237 L135 240 L130 242 L125 245 L120 247 L115 249 L110 252 L105 254 L100 256 L95 258 L90 260 L85 262 L80 264 L75 266 L70 267 L65 269 L60 270 L55 271 L50 272 L45 273 L40 273 L35 274 L30 274 L25 274Z" fill="url(#stripe-dots)"/>
                <path d="M36 289 L41 282 L46 281 L51 280 L56 279 L61 278 L66 277 L71 275 L76 274 L81 272 L86 270 L91 268 L96 266 L101 264 L106 262 L111 260 L116 258 L121 255 L126 253 L131 251 L136 248 L141 246 L146 244 L151 242 L156 240 L158 239 L159 252 L157 253 L152 255 L147 257 L142 259 L137 261 L132 263 L127 265 L122 267 L117 270 L112 272 L107 274 L102 276 L97 278 L92 280 L87 281 L82 283 L77 284 L72 286 L67 287 L62 288 L57 289 L52 291 L47 292 L42 292 L37 293Z" fill="url(#stripe-dots)"/>
                <path d="M44 308 L49 300 L54 298 L59 297 L64 296 L69 295 L74 294 L79 292 L84 291 L89 289 L94 287 L95 287 L96 298 L95 299 L90 300 L85 301 L80 303 L75 304 L70 305 L65 306 L60 307 L55 308 L50 310 L45 310Z" fill="url(#stripe-dots)"/>
              </g>
            </svg>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 z-10">

            {/* Logo */}
            <div className="flex items-center justify-center mb-2">
              <div className="text-center">
                <img src="/logo-suged.png" alt="SUGED - versão de demonstração" className="h-20 mx-auto object-contain" />
                <div className="text-xs text-gray-500 leading-tight mt-2">PORTAL DE MONITORAMENTO — VERSÃO DE DEMONSTRAÇÃO</div>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4 text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 mt-4">
              {/* Email input */}
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Usuário"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"
                />
              </div>

              {/* Password input */}
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Senha"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"
                />
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl font-bold text-white text-base tracking-wide transition-all"
                style={{ background: loading ? '#4b7a5c' : 'linear-gradient(135deg, #15803d 0%, #166534 100%)' }}
              >
                {loading ? 'Entrando...' : 'Entrar'}
              </button>
            </form>

            {/* Links */}
            <div className="flex justify-center mt-3 text-sm">
              <span className="text-blue-600 cursor-pointer hover:underline">Esqueceu a senha?</span>
            </div>

            {/* Welcome text */}
            <div className="text-center mt-5">
              <span className="text-blue-900 font-black text-base tracking-widest">BEM-VINDO AO FUTURO</span>
            </div>
          </div>

          {/* Acesso público da demonstração (usuário somente de consulta) */}
          <p className="z-10 mt-3 rounded-md bg-white/85 px-3 py-1.5 text-center text-[11px] leading-snug text-gray-600 shadow-sm">
            Acesso de demonstração (somente consulta):{' '}
            <span className="font-semibold text-gray-800 select-all">consulta@teste.com</span> · senha:{' '}
            <span className="font-semibold text-gray-800 select-all">1234567</span>
          </p>
        </div>
      </div>

      {/* Aviso: dados fictícios */}
      <DemoBanner className="z-10" />
    </div>
  );
}
