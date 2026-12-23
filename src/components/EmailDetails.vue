<template>
  <div v-if="email" class="email-details">
    <div class="email-details__actions">
      <RouterLink :to="listPath" class="email-details__button email-details__button--white">
        Close (Esc)
      </RouterLink>
      <Actions :email-id="email.id" :is-archived="isArchived" :email-unread="email.unread" shortcuts />
    </div>
    <div class="email-details__header">
      <h1>{{ email.from }}</h1>
      <h2>{{ email.subject }}</h2>
    </div>
    <div class="email-details__body">
      <p>{{ email.body }}</p>
    </div>
  </div>
  <p v-else>Email not found. <RouterLink to="/inbox">Back to inbox</RouterLink></p>
</template>

<script>
import { mapGetters } from "vuex";
import Actions from "@/components/Actions.vue";
import { shortcutKey } from "@/shortcuts";

export default {
  name: "EmailView",
  props: {
    emailId: {
      default: null,
    },
  },
  components: {
    Actions,
  },
  computed: {
    ...mapGetters(["getEmailById"]),
    email() {
      return this.emailId !== null ? this.getEmailById(this.emailId) : null;
    },
    isArchived() {
      return this.$store.state.archivedEmails.some((email) => email.id === this.emailId);
    },
    listPath() {
      return this.isArchived ? "/archive" : "/inbox";
    },
  },
  mounted() {
    window.addEventListener("keydown", this.closeOnEscape);
  },
  beforeUnmount() {
    window.removeEventListener("keydown", this.closeOnEscape);
  },
  methods: {
    closeOnEscape(event) {
      if (shortcutKey(event) === "escape") this.$router.push(this.listPath);
    },
    markAsRead(id) {
      this.$store.commit("markAsRead", id);
    },
    archive(id) {
      this.$store.commit("archiveEmail", id);
    },
  },
};
</script>

<style lang="scss" scoped>
.email-details {
  &__actions {
    display: flex;
    gap: 10px;
  }

  &__button {
    background-color: #fff;
    border: 1px solid #ccc;
    border-radius: 4px;
    padding: 10px;
    cursor: pointer;
    margin: 0 10px;
    font-size: large;

    &--white {
      text-decoration: none;
      color: inherit;
    }
  }
}
</style>
