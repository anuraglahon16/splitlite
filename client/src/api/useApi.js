import { useMemo } from 'react';
import * as client from './client.js';
import { useSession } from '../auth/SessionProvider.jsx';

// Returns the protected API functions bound to the current access token.
// A 401 from any call clears the session (the token is no longer valid).
export function useApi() {
  const { accessToken, signOut } = useSession();

  return useMemo(() => {
    const call = async (fn, ...args) => {
      try {
        return await fn(accessToken, ...args);
      } catch (err) {
        if (err.status === 401) signOut();
        throw err;
      }
    };
    return {
      listGroups: () => call(client.listGroups),
      createGroup: (name) => call(client.createGroup, name),
      getGroup: (id) => call(client.getGroup, id),
      addMember: (groupId, name) => call(client.addMember, groupId, name),
      addExpense: (groupId, expense) => call(client.addExpense, groupId, expense),
    };
  }, [accessToken, signOut]);
}
