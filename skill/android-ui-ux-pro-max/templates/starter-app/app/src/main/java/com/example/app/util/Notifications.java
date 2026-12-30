package com.example.app.util;

import android.Manifest;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationChannelCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.example.app.MainActivity;
import com.example.app.R;

/** Channel, permission state and one sample notification. */
public final class Notifications {

    private static final String CHANNEL_REMINDERS = "reminders";
    private static final int ID_REMINDER = 1;

    private Notifications() { }

    /** Call from Application.onCreate(). Creating a channel that exists changes nothing. */
    public static void createChannel(@NonNull Context context) {
        NotificationManagerCompat.from(context).createNotificationChannel(
                new NotificationChannelCompat.Builder(CHANNEL_REMINDERS, NotificationManagerCompat.IMPORTANCE_DEFAULT)
                        .setName(context.getString(R.string.channel_reminders))
                        .build());
    }

    public static boolean areAllowed(@NonNull Context context) {
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }

    /** Android 13 and newer ask the user; older versions allow notifications from the start. */
    public static boolean mustAsk(@NonNull Context context) {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !areAllowed(context);
    }

    /** The system page where the user turns notifications on or off. */
    @NonNull
    public static Intent settingsIntent(@NonNull Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName());
        }
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.fromParts("package", context.getPackageName(), null));
    }

    /** @return false if notifications are not allowed */
    public static boolean sendReminder(@NonNull Context context) {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) return false;
        PendingIntent open = PendingIntent.getActivity(context, 0,
                new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_IMMUTABLE);
        NotificationManagerCompat.from(context).notify(ID_REMINDER,
                new NotificationCompat.Builder(context, CHANNEL_REMINDERS)
                        .setSmallIcon(R.drawable.ic_school)
                        .setContentTitle(context.getString(R.string.notification_title))
                        .setContentText(context.getString(R.string.notification_text))
                        .setContentIntent(open)
                        .setAutoCancel(true)
                        .build());
        return true;
    }
}
