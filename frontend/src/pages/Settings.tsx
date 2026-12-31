// Settings page: profile summary (email, role), display-name update, and
// sign out. Name changes are persisted through the backend (public.users).

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'sonner';
import { LogOut, Save, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  fetchCurrentUser,
  updateProfileName,
} from '@/features/auth/services/auth-service';
import { siteConfig } from '@/config/site';

const Settings: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const profile = await fetchCurrentUser();
        if (active) setName(profile.name);
      } catch {
        if (active) setName(user?.name ?? '');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.name]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfileName(name.trim());
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to update profile'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Settings | {siteConfig.name}</title>
      </Helmet>
      <div className="container mx-auto px-4 py-8 max-w-xl">
        <h1 className="text-2xl font-bold mb-6">Account Settings</h1>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <UserIcon className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">{user?.email}</CardTitle>
                <CardDescription>
                  <Badge variant={user?.role === 'ADMIN' ? 'default' : 'secondary'}>
                    {user?.role ?? 'USER'}
                  </Badge>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="settings-name">Display name</Label>
                <Input
                  id="settings-name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="h-12"
                  disabled={isLoading || isSaving}
                />
              </div>
              <Button type="submit" disabled={isLoading || isSaving}>
                {isSaving ? (
                  'Saving…'
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save changes
                  </>
                )}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-border">
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => logout()}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default Settings;
