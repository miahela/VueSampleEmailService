<template>
  <div class="actions">
    <button @click.stop="toggleArchive($event, emailId)">
      {{ isArchived ? "Unarchive" : "Archive" }}{{ shortcuts ? " (a)" : "" }}
    </button>
    <button @click.stop="toggleReadStatus($event, emailId)">
      {{ emailUnread ? "Mark as read" : "Mark as unread" }}{{ shortcuts ? " (r)" : "" }}
    </button>
  </div>
</template>
  
<script>
import { shortcutKey } from "@/shortcuts";

export default {
  name: "Actions",
  props: {
    emailId: {
      default: null,
    },
    isArchived: {
      default: false,
    },
    emailUnread: {
      default: true,
    },
    // Lets the a and r keys trigger these buttons. Use on one set of actions per page.
    shortcuts: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    selectedEmails() {
      return this.$store.state.selectedEmails;
    },
  },
  mounted() {
    if (this.shortcuts) window.addEventListener("keydown", this.onKeydown);
  },
  beforeUnmount() {
    window.removeEventListener("keydown", this.onKeydown);
  },
  methods: {
    onKeydown(event) {
      const key = shortcutKey(event);
      if (key === "a") this.toggleArchive(event, this.emailId);
      if (key === "r") this.toggleReadStatus(event, this.emailId);
    },
    toggleReadStatus(event, emailId) {
      event.stopPropagation();
      const mutation = this.emailUnread ? "markAsRead" : "markAsUnread";
      if (emailId !== null) {
        this.$store.commit(mutation, emailId);
      } else if (this.selectedEmails.size > 0) {
        this.selectedEmails.forEach((emailId) => {
          this.$store.commit(mutation, emailId);
        });
      }
    },
    toggleArchive(event, emailId) {
      event.stopPropagation();
      const mutation = this.isArchived ? "unarchiveEmail" : "archiveEmail";
      if (emailId !== null) {
        this.$store.commit(mutation, emailId);
      } else if (this.selectedEmails.size > 0) {
        this.selectedEmails.forEach((emailId) => {
          this.$store.commit(mutation, emailId);
        });
      }
    },
  },
};
</script>
  
<style scoped>
.actions {
  display: flex;
  gap: 10px;
}

button {
  background-color: #fff;
  border: 1px solid #ccc;
  border-radius: 3px;
  cursor: pointer;
  padding: 5px;
  z-index: 100;
}

button:hover {
  background-color: #f5f5f5;
}
</style>