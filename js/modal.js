// js/modal.js

// Référence globale aux modales ouvertes pour la gestion de l'échap
let activeModalElement = null;

export function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        // Remove existing listener to prevent duplicates if modal is opened multiple times
        modal.removeEventListener('click', handleOutsideClick);
        // Add the event listener for closing on outside click
        modal.addEventListener('click', handleOutsideClick);
        activeModalElement = modal; // Garde une référence à la modale active
        document.body.classList.add('modal-open'); // Ajoute une classe au body pour empêcher le défilement
    }
}

export function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        // Retire l'écouteur d'événement pour le clic en dehors pour éviter les fuites de mémoire
        modal.removeEventListener('click', handleOutsideClick);
        activeModalElement = null; // Réinitialise la référence
        document.body.classList.remove('modal-open'); // Retire la classe
    }
}

// Fonction utilitaire pour gérer le clic en dehors du contenu de la modale
function handleOutsideClick(event) {
    // Check if the click occurred directly on the modal overlay, not inside its content
    // 'event.target' is the element that was actually clicked.
    // 'event.currentTarget' is the element to which the event listener is attached (the modal itself).
    if (event.target === event.currentTarget) {
        closeModal(event.currentTarget.id);
    }
}

// Attacher les écouteurs de fermeture (bouton X et bouton "Fermer") au chargement du DOM
document.addEventListener('DOMContentLoaded', () => {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        // Bouton de fermeture (X)
        const closeButton = modal.querySelector('.close-button');
        if (closeButton) {
            closeButton.addEventListener('click', () => closeModal(modal.id));
        }

        // Bouton "Fermer"
        const specificCloseButton = modal.querySelector('#close-modal-btn'); // Cible le bouton par son ID
        if (specificCloseButton) {
            specificCloseButton.addEventListener('click', () => closeModal(modal.id));
        }
    });

    // Gérer la touche Échap pour n'importe quelle modale ouverte
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && activeModalElement) {
            closeModal(activeModalElement.id);
        }
    });
});