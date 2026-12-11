"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/domain/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { changePasswordAction } from "@/server/actions/profile";

export function ChangePasswordCard() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});

    try {
      const result = await changePasswordAction({ password, confirmPassword });
      if (!result.success) {
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        toast.error(result.error.message);
        return;
      }

      setPassword("");
      setConfirmPassword("");
      toast.success("Password updated.");
    } catch {
      toast.error("Unable to update password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-charcoal/20">
      <CardHeader>
        <CardTitle className="text-lg">Change Password</CardTitle>
        <CardDescription>
          Update the password associated with your Supabase Auth identity.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <PasswordInput
            label="New password"
            name="password"
            autoComplete="new-password"
            hint="Minimum 8 characters with at least one letter and one number."
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password?.[0]}
          />
          <PasswordInput
            label="Confirm new password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword?.[0]}
          />
          <div className="flex justify-end pt-2">
            <Button type="submit" variant="outline" size="md" isLoading={saving}>
              {saving ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
