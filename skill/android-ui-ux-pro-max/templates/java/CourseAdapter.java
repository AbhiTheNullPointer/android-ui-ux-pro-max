package com.example.app.ui.courses;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.ListAdapter;
import androidx.recyclerview.widget.RecyclerView;
import com.google.android.material.card.MaterialCardView;
import com.google.android.material.progressindicator.LinearProgressIndicator;

/**
 * RecyclerView adapter for course cards.
 * Uses ListAdapter + DiffUtil for efficient updates.
 * Replace Course with your actual model class.
 */
public class CourseAdapter extends ListAdapter<Course, CourseAdapter.CourseViewHolder> {

    public interface OnCourseClickListener {
        void onCourseClick(Course course);
    }

    private final OnCourseClickListener listener;

    public CourseAdapter(@NonNull OnCourseClickListener listener) {
        super(DIFF_CALLBACK);
        this.listener = listener;
    }

    @NonNull
    @Override
    public CourseViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext())
                .inflate(R.layout.item_course_card, parent, false);
        return new CourseViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull CourseViewHolder holder, int position) {
        holder.bind(getItem(position), listener);
    }

    // -------------------------------------------------------------------------
    // ViewHolder
    // -------------------------------------------------------------------------

    static class CourseViewHolder extends RecyclerView.ViewHolder {

        private final MaterialCardView card;
        private final TextView title;
        private final TextView lessonCount;
        private final LinearProgressIndicator progress;

        CourseViewHolder(@NonNull View itemView) {
            super(itemView);
            card        = (MaterialCardView) itemView;
            title       = itemView.findViewById(R.id.item_course_name);
            lessonCount = itemView.findViewById(R.id.item_lessons);
            progress    = itemView.findViewById(R.id.item_progress);
        }

        void bind(@NonNull Course course, @NonNull OnCourseClickListener listener) {
            title.setText(course.getTitle());
            lessonCount.setText(itemView.getContext().getResources()
                    .getQuantityString(R.plurals.lesson_count, course.getLessonCount(), course.getLessonCount()));
            progress.setProgressCompat(course.getProgressPercent(), false);

            // Accessibility: announce the whole card as one unit
            card.setContentDescription(itemView.getContext().getString(
                    R.string.course_card_description,
                    course.getTitle(),
                    course.getProgressPercent()));

            card.setOnClickListener(v -> listener.onCourseClick(course));
        }
    }

    // -------------------------------------------------------------------------
    // DiffUtil
    // -------------------------------------------------------------------------

    private static final DiffUtil.ItemCallback<Course> DIFF_CALLBACK = new DiffUtil.ItemCallback<Course>() {
        @Override
        public boolean areItemsTheSame(@NonNull Course oldItem, @NonNull Course newItem) {
            return oldItem.getId().equals(newItem.getId());
        }

        @Override
        public boolean areContentsTheSame(@NonNull Course oldItem, @NonNull Course newItem) {
            return oldItem.equals(newItem);
        }
    };
}
