export default function SearchPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gold mb-4">🔍 Buscar</h1>
      <div className="max-w-md">
        <input 
          type="text" 
          placeholder="Buscar acompanhantes, cidades..." 
          className="w-full input-dark mb-4" 
        />
        <button className="btn-gold w-full">Buscar</button>
      </div>
      <p className="text-gray-400 mt-8">Resultados da busca aparecerão aqui.</p>
    </div>
  )
}
