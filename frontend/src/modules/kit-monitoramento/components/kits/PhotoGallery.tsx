// GALERIA DE FOTOS DE UM KIT: miniaturas; clicar abre a foto grande (lightbox).
// Se "onDelete" for informado, cada foto ganha um botão de excluir.
//
import { useState } from 'react';
import { KitPhoto } from '../../types';
import Modal from '@/core/components/ui/Modal';

interface PhotoGalleryProps {
  photos: KitPhoto[];
  onDelete?: (photo: KitPhoto) => void;
}

export default function PhotoGallery({ photos, onDelete }: PhotoGalleryProps) {
  // Foto aberta em tamanho grande (ou nenhuma).
  const [lightboxPhoto, setLightboxPhoto] = useState<KitPhoto | null>(null);

  if (photos.length === 0) {
    return <p className="text-sm text-gray-400 py-4 text-center">Nenhuma foto cadastrada</p>;
  }

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {photos.map((photo) => (
          <div key={photo.id} className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200">
            <img
              src={photo.url}
              alt={photo.originalName}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setLightboxPhoto(photo)}
            />
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(photo)}
                className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                title="Excluir foto"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      <Modal
        open={!!lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
        title={lightboxPhoto?.originalName ?? 'Foto'}
        size="lg"
      >
        {lightboxPhoto && (
          <img src={lightboxPhoto.url} alt={lightboxPhoto.originalName} className="w-full h-auto rounded-lg" />
        )}
      </Modal>
    </>
  );
}
