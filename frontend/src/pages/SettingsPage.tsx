import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/lib/utils';

export function SettingsPage(): React.JSX.Element {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Account Settings</h2>
        <p className="text-sm text-slate-500">
          View your profile details and manage your session.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-slate-900">Profile Information</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3 text-sm">
            <UserIcon className="h-4 w-4 text-slate-400" />
            <span className="text-slate-500 w-24">Name:</span>
            <span className="font-medium text-slate-900">{user?.name || 'Not signed in'}</span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <Mail className="h-4 w-4 text-slate-400" />
            <span className="text-slate-500 w-24">Email:</span>
            <span className="font-medium text-slate-900">{user?.email || '—'}</span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <ShieldCheck className="h-4 w-4 text-slate-400" />
            <span className="text-slate-500 w-24">Member since:</span>
            <span className="font-medium text-slate-900">
              {user?.createdAt ? formatDate(user.createdAt) : '—'}
            </span>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <Button
              variant="outline"
              onClick={() => {
                void handleSignOut();
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}