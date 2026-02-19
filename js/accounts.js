import { openModal, closeModal } from './modal.js';

const API_BASE_URL = 'http://localhost:5000/api/admin'; // Base URL de votre API

let currentPage = 1;
const limit = 10; // Nombre d'éléments par page
let totalPages = 1;

const accountsTableBody = document.getElementById('accounts-table-body');
const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');
const applyFiltersBtn = document.getElementById('apply-filters-btn');
const prevPageBtn = document.getElementById('prev-page-btn');
const nextPageBtn = document.getElementById('next-page-btn');
const pageInfoSpan = document.getElementById('page-info');
const addAccountBtn = document.getElementById('add-account-btn'); // Bouton "Ajouter un compte"


// Fonction pour charger les comptes depuis l'API
async function loadAccounts() {
    accountsTableBody.innerHTML = '<tr><td colspan="6" class="loading-message"><i class="fas fa-spinner fa-spin"></i> Chargement des comptes...</td></tr>';
    
    const searchTerm = searchInput.value;
    const filterStatus = statusFilter.value;
    const offset = (currentPage - 1) * limit;

    let url = `${API_BASE_URL}/accounts?limit=${limit}&offset=${offset}`;
    if (searchTerm) {
        url += `&search=${encodeURIComponent(searchTerm)}`;
    }
    if (filterStatus) {
        url += `&status=${encodeURIComponent(filterStatus)}`;
    }

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }

        const data = await response.json(); // Le backend devrait retourner { accounts: [...], total: N }
        const accounts = data.accounts;
        const totalAccounts = data.total;

        totalPages = Math.ceil(totalAccounts / limit);
        updatePaginationControls();

        accountsTableBody.innerHTML = ''; // Vider le message de chargement
        
        if (accounts.length === 0) {
            accountsTableBody.innerHTML = '<tr><td colspan="6" class="no-data-message">Aucun compte trouvé avec ces critères.</td></tr>';
            return;
        }

        accounts.forEach(account => {
            const row = document.createElement('tr');
            const statusClass = account.status === 'active' ? 'active' : (account.status === 'blocked' ? 'blocked' : 'closed');
            const formattedBalance = parseFloat(account.balance).toLocaleString('fr-FR', { // Convertir en nombre avant toLocaleString
                style: 'currency',
                currency: account.currency
            });

            row.innerHTML = `
                <td>${account.account_number}</td>
                <td>${account.first_name} ${account.last_name}</td>
                <td>${account.account_type.charAt(0).toUpperCase() + account.account_type.slice(1)}</td>
                <td>${formattedBalance}</td>
                <td><span class="status ${statusClass}">${account.status.charAt(0).toUpperCase() + account.status.slice(1)}</span></td>
                <td>
                    <button class="btn-action view-details" data-id="${account.id}"><i class="fas fa-info-circle"></i> Détails</button>
                    <button class="btn-action btn-danger block-account" data-id="${account.id}" data-status="${account.status}" ${account.status === 'blocked' ? 'disabled' : ''}>
                        <i class="fas fa-ban"></i> ${account.status === 'blocked' ? 'Bloqué' : 'Bloquer'}
                    </button>
                </td>
            `;
            accountsTableBody.appendChild(row);
        });

        // Ajouter des écouteurs d'événements aux boutons nouvellement créés
        document.querySelectorAll('.view-details').forEach(button => {
            button.addEventListener('click', (event) => showAccountDetails(event.currentTarget.dataset.id));
        });
        document.querySelectorAll('.block-account').forEach(button => {
            button.addEventListener('click', (event) => toggleAccountStatus(event.currentTarget.dataset.id, event.currentTarget.dataset.status));
        });

    } catch (error) {
        console.error('Erreur lors du chargement des comptes :', error);
        accountsTableBody.innerHTML = '<tr><td colspan="6" class="error-message"><i class="fas fa-exclamation-triangle"></i> Erreur lors du chargement des comptes. Veuillez réessayer.</td></tr>';
    }
}

// Fonction pour afficher les détails d'un compte dans une modale
async function showAccountDetails(accountId) {
    const modalBodyContent = document.getElementById('modal-body-content');
    modalBodyContent.innerHTML = '<p class="loading-message"><i class="fas fa-spinner fa-spin"></i> Chargement des détails...</p>';
    openModal('account-details-modal');

    try {
        const response = await fetch(`${API_BASE_URL}/accounts/${accountId}`);
        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }
        const accountDetails = await response.json();

        const formattedBalance = parseFloat(accountDetails.balance).toLocaleString('fr-FR', {
            style: 'currency',
            currency: accountDetails.currency
        });
        const createdAt = new Date(accountDetails.created_at).toLocaleDateString('fr-FR');
        const updatedAt = accountDetails.updated_at ? new Date(accountDetails.updated_at).toLocaleDateString('fr-FR') : 'N/A';

        modalBodyContent.innerHTML = `
            <p><strong>Numéro de compte:</strong> ${accountDetails.account_number}</p>
            <p><strong>Client:</strong> ${accountDetails.first_name} ${accountDetails.last_name}</p>
            <p><strong>Email client:</strong> ${accountDetails.email}</p>
            <p><strong>Type de compte:</strong> ${accountDetails.account_type.charAt(0).toUpperCase() + accountDetails.account_type.slice(1)}</p>
            <p><strong>Solde:</strong> ${formattedBalance}</p>
            <p><strong>Devise:</strong> ${accountDetails.currency}</p>
            <p><strong>Statut:</strong> <span class="status ${accountDetails.status}">${accountDetails.status.charAt(0).toUpperCase() + accountDetails.status.slice(1)}</span></p>
            <p><strong>Créé le:</strong> ${createdAt}</p>
            <p><strong>Dernière mise à jour:</strong> ${updatedAt}</p>
        `;
    } catch (error) {
        console.error('Erreur lors de la récupération des détails du compte :', error);
        modalBodyContent.innerHTML = '<p class="error-message"><i class="fas fa-exclamation-triangle"></i> Impossible de récupérer les détails du compte.</p>';
    }
}

// Fonction pour bloquer/débloquer un compte
async function toggleAccountStatus(accountId, currentStatus) {
    if (!confirm(`Voulez-vous vraiment ${currentStatus === 'active' ? 'bloquer' : 'débloquer'} ce compte ?`)) {
        return;
    }

    const newStatus = currentStatus === 'active' ? 'blocked' : 'active';
    const button = document.querySelector(`.block-account[data-id="${accountId}"]`);
    if (button) button.disabled = true; // Désactiver le bouton pendant la requête

    try {
        const response = await fetch(`${API_BASE_URL}/accounts/${accountId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: newStatus }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || `Erreur HTTP: ${response.status}`);
        }

        alert(`Compte ${newStatus === 'blocked' ? 'bloqué' : 'débloqué'} avec succès !`);
        loadAccounts(); // Recharger les comptes pour mettre à jour la table
    } catch (error) {
        console.error(`Erreur lors de la modification du statut du compte ${accountId}:`, error);
        alert(`Échec de la modification du statut: ${error.message}`);
    } finally {
        if (button) button.disabled = false; // Réactiver le bouton
    }
}

// Fonctions de pagination
function updatePaginationControls() {
    pageInfoSpan.textContent = `Page ${currentPage} sur ${totalPages}`;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
}

prevPageBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        loadAccounts();
    }
});

nextPageBtn.addEventListener('click', () => {
    if (currentPage < totalPages) {
        currentPage++;
        loadAccounts();
    }
});

// Écouteurs d'événements pour les filtres
applyFiltersBtn.addEventListener('click', () => {
    currentPage = 1; // Réinitialiser à la première page lors de l'application de filtres
    loadAccounts();
});

searchInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        currentPage = 1;
        loadAccounts();
    }
});

// Écouteur pour le bouton "Ajouter un compte" (placeholder)
addAccountBtn.addEventListener('click', () => {
    alert("Fonctionnalité d'ajout de compte à implémenter !");
    // Ici, vous ouvririez une autre modale ou redirigeriez vers une page d'ajout
});


// Chargement initial des comptes au chargement de la page
document.addEventListener('DOMContentLoaded', loadAccounts);