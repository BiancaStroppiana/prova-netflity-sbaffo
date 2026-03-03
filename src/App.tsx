import { useState, useEffect } from 'react';
import './App.css';

// 1. DEFINIZIONE DELLA STRUTTURA (Per evitare errori su Netlify)
interface Vinyl {
  id: number;
  title: string;
  artist: string;
  year: string;
  format?: string;
  price: string;
  imageUrl: string;
  label: string;
  code: string;
  genre: string;
  vinylCond: string;
  sleeveCond: string;
  target?: string;
}

const initialCollection: Vinyl[] = [
  { 
    id: 1, title: 'Volevo Essere Un Duro', artist: 'Lucio Corsi', year: '2025', 
    format: 'Vinyl - LP', price: '35.91', imageUrl: 'https://placehold.co/200x200/e0e0e0/666666?text=Lucio+Corsi',
    label: 'Sugar Music', code: 'LUC001', genre: 'Pop', vinylCond: 'NM', sleeveCond: 'NM'
  }
];

export default function App() {
  // 2. STATO TIPIZZATO
  const [collection, setCollection] = useState<Vinyl[]>(() => {
    const saved = localStorage.getItem('vinylCollectionData');
    return saved ? JSON.parse(saved) : initialCollection;
  });

  const [wishlist, setWishlist] = useState<Vinyl[]>(() => {
    const saved = localStorage.getItem('vinylWishlistData');
    return saved ? JSON.parse(saved) : [];
  });

  const [showForm, setShowForm] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchTitle, setSearchTitle] = useState('');
  const [searchArtist, setSearchArtist] = useState('');
  const [searchGenre, setSearchGenre] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof Vinyl; direction: 'asc' | 'desc' }>({ key: 'id', direction: 'desc' });
  const [activeTab, setActiveTab] = useState<'collezione' | 'wishlist'>('collezione');
  const [selectedVinyl, setSelectedVinyl] = useState<Vinyl | null>(null);

  const [newVinyl, setNewVinyl] = useState<Vinyl>({
    id: 0, title: '', artist: '', year: '', format: '', price: '', imageUrl: '', 
    label: '', code: '', genre: '', vinylCond: 'M', sleeveCond: 'M', target: 'collezione'
  });

  useEffect(() => {
    localStorage.setItem('vinylCollectionData', JSON.stringify(collection));
    localStorage.setItem('vinylWishlistData', JSON.stringify(wishlist));
  }, [collection, wishlist]);

  // 3. LOGICA CARICAMENTO FILE (Corretta e spostata fuori dallo stato)
  const handleFileChange = (e: any) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("L'immagine è troppo grande! Carica un file più leggero di 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewVinyl({ ...newVinyl, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddVinyl = (e: any) => {
    e.preventDefault();
    const vinylToAdd = { 
      ...newVinyl, 
      id: Date.now(), 
      imageUrl: newVinyl.imageUrl || 'https://placehold.co/200x200/e0e0e0/666666?text=No+Cover' 
    };
    if (newVinyl.target === 'collezione') setCollection([...collection, vinylToAdd]);
    else setWishlist([...wishlist, vinylToAdd]);
    
    setNewVinyl({ ...newVinyl, title: '', artist: '', year: '', price: '', label: '', code: '', genre: '', imageUrl: '' });
    setShowForm(false); 
  };

  const handleRemove = (id: number, fromList: string) => {
    if (fromList === 'collezione') setCollection(collection.filter(v => v.id !== id));
    else setWishlist(wishlist.filter(v => v.id !== id));
  };

  const handleMoveToCollection = (vinyl: Vinyl) => {
    setWishlist(wishlist.filter((v) => v.id !== vinyl.id));
    setCollection([...collection, { ...vinyl, target: 'collezione' }]);
  };

  const processList = (list: Vinyl[]) => {
    let filtered = list.filter(v => 
      v.title.toLowerCase().includes(searchTitle.toLowerCase()) &&
      v.artist.toLowerCase().includes(searchArtist.toLowerCase()) &&
      (v.genre || "").toLowerCase().includes(searchGenre.toLowerCase())
    );
    return filtered.sort((a, b) => {
      let valA = a[sortConfig.key] || 0;
      let valB = b[sortConfig.key] || 0;
      if (sortConfig.key === 'price' || sortConfig.key === 'year') {
        valA = parseFloat(valA as string) || 0;
        valB = parseFloat(valB as string) || 0;
      }
      return sortConfig.direction === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
    });
  };

  const currentList = processList(activeTab === 'collezione' ? collection : wishlist);
  const collectionValue = collection.reduce((t, v) => t + (parseFloat(v.price) || 0), 0);

  return (
    <div className="container">
      <header>
        <h1>Vinyl inventory</h1>
        <div className="stats-bar">
          <div className="collection-stats">Valore: <strong>€ {collectionValue.toFixed(2)}</strong></div>
          <button className={`toggle-btn ${showForm ? 'active' : ''}`} onClick={() => setShowForm(!showForm)}>
            {showForm ? '✕ Chiudi' : '✚ Aggiungi Vinile'}
          </button>
          <button className={`toggle-btn ${showFilters ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)}>
            🔍 Cerca
          </button>
          <select className="sort-select" onChange={(e) => {
            const [key, dir] = e.target.value.split('-');
            setSortConfig({ key: key as keyof Vinyl, direction: dir as 'asc' | 'desc' });
          }}>
            <option value="id-desc">Ordinamento: Recenti</option>
            <option value="price-asc">Prezzo: Min-Max</option>
            <option value="price-desc">Prezzo: Max-Min</option>
            <option value="year-desc">Anno: Nuovi</option>
          </select>
        </div>

        {showFilters && (
          <div className="filter-section">
            <input type="text" placeholder="Cerca Titolo..." value={searchTitle} onChange={(e) => setSearchTitle(e.target.value)} />
            <input type="text" placeholder="Cerca Artista..." value={searchArtist} onChange={(e) => setSearchArtist(e.target.value)} />
            <input type="text" placeholder="Cerca Genere..." value={searchGenre} onChange={(e) => setSearchGenre(e.target.value)} />
            <button className="clear-btn" onClick={() => {setSearchTitle(''); setSearchArtist(''); setSearchGenre('');}}>Reset</button>
          </div>
        )}

        <nav className="tabs">
          <button className={`tab ${activeTab === 'collezione' ? 'active' : ''}`} onClick={() => setActiveTab('collezione')}>Collezione ({collection.length})</button>
          <button className={`tab ${activeTab === 'wishlist' ? 'active' : ''}`} onClick={() => setActiveTab('wishlist')}>Wishlist ({wishlist.length})</button>
        </nav>
      </header>

      {showForm && (
        <section className="add-form-section">
          <form onSubmit={handleAddVinyl} className="add-form">
            <div className="form-group">
              <input type="text" placeholder="Titolo" value={newVinyl.title} onChange={e => setNewVinyl({...newVinyl, title: e.target.value})} required />
              <input type="text" placeholder="Artista" value={newVinyl.artist} onChange={e => setNewVinyl({...newVinyl, artist: e.target.value})} required />
              <input type="text" placeholder="Etichetta" value={newVinyl.label} onChange={e => setNewVinyl({...newVinyl, label: e.target.value})} />
              <input type="text" placeholder="Codice" value={newVinyl.code} onChange={e => setNewVinyl({...newVinyl, code: e.target.value})} />
            </div>
            <div className="form-group">
              <select value={newVinyl.genre} onChange={e => setNewVinyl({...newVinyl, genre: e.target.value})}>
                <option value="">Scegli Genere</option>
                <option value="Electronic">Electronic</option><option value="Rock">Rock</option><option value="Pop">Pop</option>
                <option value="Funk / Soul">Funk / Soul</option><option value="Jazz">Jazz</option>
                <option value="Folk, World, & Country">Folk, World, & Country</option><option value="Classical">Classical</option>
                <option value="Hip Hop">Hip Hop</option><option value="Stage & Screen">Stage & Screen</option>
                <option value="Latin">Latin</option><option value="Blues">Blues</option><option value="Reggae">Reggae</option>
                <option value="Non-Music">Non-Music</option><option value="Children's">Children's</option>
                <option value="Brass & Military">Brass & Military</option>
              </select>
              <input type="number" placeholder="Anno" value={newVinyl.year} onChange={e => setNewVinyl({...newVinyl, year: e.target.value})} />
              <input type="number" step="0.01" placeholder="Prezzo €" value={newVinyl.price} onChange={e => setNewVinyl({...newVinyl, price: e.target.value})} />
              <select value={newVinyl.vinylCond} onChange={e => setNewVinyl({...newVinyl, vinylCond: e.target.value})}>
                <option value="">Cond. Vinile</option>
                <option value="M">Mint (M)</option><option value="NM">Near Mint (NM)</option><option value="VG+">Very Good Plus (VG+)</option>
                <option value="VG">Very Good (VG)</option><option value="G">Good (G)</option>
              </select>
              <select value={newVinyl.sleeveCond} onChange={e => setNewVinyl({...newVinyl, sleeveCond: e.target.value})}>
                <option value="">Cond. Copertina</option>
                <option value="M">Mint (M)</option><option value="NM">Near Mint (NM)</option><option value="VG+">Very Good Plus (VG+)</option>
                <option value="VG">Very Good (VG)</option><option value="G">Good (G)</option>
              </select>
            </div>
            <div className="form-group">
              <input type="url" placeholder="URL Immagine" value={newVinyl.imageUrl} onChange={e => setNewVinyl({...newVinyl, imageUrl: e.target.value})} />
              <div className="file-input-wrapper">
                <label htmlFor="file-upload" className="custom-file-upload">📁 Carica da PC</label>
                <input id="file-upload" type="file" accept="image/*" onChange={handleFileChange} style={{display: 'none'}} />
              </div>
              <select value={newVinyl.target} onChange={e => setNewVinyl({...newVinyl, target: e.target.value})}>
                <option value="collezione">In Collezione</option><option value="wishlist">In Wishlist</option>
              </select>
              <button type="submit" className="btn-add">Aggiungi</button>
            </div>
          </form>
        </section>
      )}

      <section className="grid-container">
        {currentList.map((vinyl) => (
          <div key={vinyl.id} className="vinyl-card">
            <div className="image-container">
              <img src={vinyl.imageUrl} alt={vinyl.title} />
              <div className="card-actions">
                <button className="info-btn" onClick={() => setSelectedVinyl(vinyl)}>ℹ</button>
                <button className="remove-btn" onClick={() => handleRemove(vinyl.id, activeTab)}>✕</button>
              </div>
            </div>
            <div className="card-info">
              <h4 className="title">{vinyl.title}</h4>
              <p className="artist">{vinyl.artist}</p>
              <p className="year-text">{vinyl.year || 'Anno n.d.'}</p> 
              <div className="price-tag">€ {parseFloat(vinyl.price || '0').toFixed(2)}</div>
              {activeTab === 'wishlist' && (
                <button className="move-to-col-btn" onClick={() => handleMoveToCollection(vinyl)}>✚ In Collezione</button>
              )}
            </div>
          </div>
        ))}
      </section>

      {selectedVinyl && (
        <div className="modal-overlay" onClick={() => setSelectedVinyl(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="close-modal" onClick={() => setSelectedVinyl(null)}>✕</button>
            <h3>Dettagli Vinile</h3>
            <div className="modal-grid">
              <img src={selectedVinyl.imageUrl} className="modal-img" alt="cover" />
              <div className="modal-details">
                <p><strong>Titolo:</strong> {selectedVinyl.title}</p>
                <p><strong>Artista:</strong> {selectedVinyl.artist}</p>
                <p><strong>Etichetta:</strong> {selectedVinyl.label || '-'}</p>
                <p><strong>Codice:</strong> {selectedVinyl.code || '-'}</p>
                <p><strong>Genere:</strong> {selectedVinyl.genre || '-'}</p>
                <p><strong>Anno:</strong> {selectedVinyl.year || '-'}</p>
                <hr />
                <p><strong>Cond. Vinile:</strong> <span className="cond-badge">{selectedVinyl.vinylCond}</span></p>
                <p><strong>Cond. Copertina:</strong> <span className="cond-badge">{selectedVinyl.sleeveCond}</span></p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}