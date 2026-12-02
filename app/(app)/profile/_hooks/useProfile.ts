'use client';

import { useCallback, useReducer, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { profileApi } from '@/lib/api/profile';
import { profileQueries } from '@/lib/queries/profile';
import { queryKeys } from '@/lib/query-keys';
import { authClient } from '@/lib/auth-client';
import type { ProfileData, ProfileEditForm } from '../_types';

interface EditModalState {
  isEditing: boolean;
  errorMessage: string | null;
  form: ProfileEditForm;
}

type EditModalAction =
  | { type: 'OPEN'; form: ProfileEditForm }
  | { type: 'CLOSE' }
  | { type: 'SET_FIELD'; field: keyof ProfileEditForm; value: string }
  | { type: 'SET_ERROR'; message: string | null };

const EMPTY_FORM: ProfileEditForm = {
  name: '',
  phone: '',
  image: '',
  bio: '',
  college: '',
  github: '',
  linkedin: '',
  portfolio: '',
};

function editModalReducer(state: EditModalState, action: EditModalAction): EditModalState {
  switch (action.type) {
    case 'OPEN':
      return { isEditing: true, errorMessage: null, form: action.form };
    case 'CLOSE':
      return { ...state, isEditing: false, errorMessage: null };
    case 'SET_FIELD':
      return { ...state, form: { ...state.form, [action.field]: action.value } };
    case 'SET_ERROR':
      return { ...state, errorMessage: action.message };
  }
}

export function useProfile() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [imgError, setImgError] = useState(false);

  const [modalState, dispatch] = useReducer(editModalReducer, {
    isEditing: false,
    errorMessage: null,
    form: EMPTY_FORM,
  });

  const { data, isLoading, error } = useQuery(profileQueries.me<ProfileData>());

  const updateMutation = useMutation({
    mutationFn: async (payload: Partial<ProfileEditForm>) => {
      dispatch({ type: 'SET_ERROR', message: null });
      return profileApi.update<{ user?: Partial<ProfileData['user']> }>(payload);
    },
    onSuccess: (result) => {
      if (result?.user) {
        queryClient.setQueryData(queryKeys.profile.me(), (prev: ProfileData | undefined) => {
          if (!prev) return prev;
          return {
            ...prev,
            user: {
              ...prev.user,
              ...result.user,
            },
          };
        });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
      dispatch({ type: 'CLOSE' });
    },
    onError: (err: Error) => {
      dispatch({ type: 'SET_ERROR', message: err.message });
    },
  });

  const handleSignOut = useCallback(async () => {
    queryClient.clear();
    await authClient.signOut();
    router.push('/sign-in');
  }, [queryClient, router]);

  const handleStartEdit = useCallback(() => {
    if (!data?.user) return;
    setImgError(false);
    dispatch({
      type: 'OPEN',
      form: {
        name: data.user.name || '',
        phone: data.user.phone || '',
        image: data.user.image || '',
        bio: data.user.bio || '',
        college: data.user.college || '',
        github: data.user.github || '',
        linkedin: data.user.linkedin || '',
        portfolio: data.user.portfolio || '',
      },
    });
  }, [data]);

  const handleCloseEdit = useCallback(() => {
    dispatch({ type: 'CLOSE' });
  }, []);

  const setEditField = useCallback((field: keyof ProfileEditForm, value: string) => {
    dispatch({ type: 'SET_FIELD', field, value });
  }, []);

  const handleSaveProfile = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      updateMutation.mutate(modalState.form);
    },
    [modalState.form, updateMutation]
  );

  const retryLoad = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
  }, [queryClient]);

  return {
    data,
    isLoading,
    error,
    imgError,
    setImgError,
    isEditing: modalState.isEditing,
    editForm: modalState.form,
    errorMessage: modalState.errorMessage,
    isSaving: updateMutation.isPending,
    handleSignOut,
    handleStartEdit,
    handleCloseEdit,
    setEditField,
    handleSaveProfile,
    retryLoad,
  };
}
