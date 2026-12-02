// What the bell counts, as on iOS (MainView.unreadMeldingen): unread meldingen, invitations from employers that arrived
// and were not opened yet, and invitations from the fair that wait for your answer. Unread e-mail is not here: it shows
// at Berichten in the menu.
export function useBellCount() {
  const notifications = useNotifications();
  const fair = useFairInvitations();
  const applications = useApplications();

  return computed(() => {
    const employerInvitations = arrivedInvitations(applications.state.value.drafts).filter((draft) => !draft.tracking?.invitation?.isRead).length;
    const fairInvitations = fair.invitations.value.filter((invitation) => invitation.answer === null).length;
    return notifications.unreadCount.value + employerInvitations + fairInvitations;
  });
}
