export const ROUTES = {
  LOGIN: '/login',
  SIGNUP: '/signup',
  CHAT: '/',
};

export const SOCKET_EVENTS = {
  JOIN: 'join',
  SEND_MESSAGE: 'send_message',
  TYPING: 'typing',
  RECEIVE_MESSAGE: 'receive_message',
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',
  TYPING_INDICATOR: 'typing_indicator',
  MESSAGE_SENT: 'message_sent',
  // Group events
  RECEIVE_GROUP_MESSAGE: 'receive_group_message',
  GROUP_TYPING: 'group_typing',
  GROUP_TYPING_INDICATOR: 'group_typing_indicator',
  GROUP_CREATED: 'group_created',
  GROUP_ADDED: 'group_added',
  LEAVE_GROUP: 'leave_group',
  GROUP_MEMBER_LEFT: 'group_member_left',
};

export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 8,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 50,
  MESSAGE_MAX_LENGTH: 1000,
};

export const MESSAGES_PER_PAGE = 50;
