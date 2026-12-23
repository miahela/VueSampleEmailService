import {
    createStore
} from 'vuex';

const findEmail = (state, id) =>
    state.emails.find((email) => email.id === id) ||
    state.archivedEmails.find((email) => email.id === id);

// Moving an email between lists also drops it from the selection.
const moveEmail = (state, from, to, emailId) => {
    const email = state[from].find((item) => item.id === emailId);
    if (!email) return;
    email.selected = false;
    state.selectedEmails.delete(emailId);
    state[to].push(email);
    state[from] = state[from].filter((item) => item.id !== emailId);
};

export const store = createStore({
    state: {
        emails: [{
                id: 1,
                from: 'John Doe',
                subject: 'Hello World',
                body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec euismod, nisl sed aliquam ultricies, nunc sapien aliquet urna, vitae aliquam nisl nunc eu nunc. Sed vitae nunc eget nisl aliquam aliquet. Sed vitae nunc eget nisl aliquam aliquet.',
                unread: true,
                selected: false,
            },
            {
                id: 2,
                from: 'Jane Doe',
                subject: 'Hello World',
                body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec euismod, nisl sed aliquam ultricies, nunc sapien aliquet urna, vitae aliquam nisl nunc eu nunc. Sed vitae nunc eget nisl aliquam aliquet. Sed vitae nunc eget nisl aliquam aliquet.',
                unread: true,
                selected: false,
            },
            {
                id: 3,
                from: 'John Smith',
                subject: 'Hello World',
                body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec euismod, nisl sed aliquam ultricies, nunc sapien aliquet urna, vitae aliquam nisl nunc eu nunc. Sed vitae nunc eget nisl aliquam aliquet. Sed vitae nunc eget nisl aliquam aliquet.',
                unread: true,
                selected: false,
            },
        ],
        archivedEmails: [],
        selectedEmails: new Set(),
    },
    getters: {
        getEmails: (state) => state.emails,
        getArchivedEmails: (state) => state.archivedEmails,
        getSelectedEmails: (state) => state.selectedEmails,
        getEmailById: (state) => (id) => findEmail(state, id),
    },
    mutations: {
        selectEmail(state, emailId) {
            findEmail(state, emailId).selected = true;
            state.selectedEmails.add(emailId);
        },
        deselectEmail(state, emailId) {
            findEmail(state, emailId).selected = false;
            state.selectedEmails.delete(emailId);
        },
        selectAll(state, emails = state.emails) {
            emails.forEach((email) => this.commit('selectEmail', email.id));
        },
        deselectAll(state) {
            [...state.selectedEmails].forEach((id) => this.commit('deselectEmail', id));
        },
        archiveEmail(state, emailId) {
            moveEmail(state, 'emails', 'archivedEmails', emailId);
        },
        unarchiveEmail(state, emailId) {
            moveEmail(state, 'archivedEmails', 'emails', emailId);
        },
        markAsRead(state, emailId) {
            findEmail(state, emailId).unread = false;
        },
        markAsUnread(state, emailId) {
            findEmail(state, emailId).unread = true;
        },
    },
});