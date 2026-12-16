export default function ForgotPasswordPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-md">
      <h1 className="text-3xl font-bold text-gold mb-4">Recuperar Senha</h1>
      <p className="text-gray-400 mb-6">Digite seu email para receber as instruções de recuperação.</p>
      <form className="space-y-4">
        <input 
          type="email" 
          placeholder="seu@email.com" 
          className="w-full input-dark" 
          required 
        />
        <button className="w-full btn-gold">Enviar</button>
      </form>
      <p className="mt-4 text-center text-gray-400">
        <a href="/login" className="text-gold hover:underline">Voltar para login</a>
      </p>
    </div>
  )
}
