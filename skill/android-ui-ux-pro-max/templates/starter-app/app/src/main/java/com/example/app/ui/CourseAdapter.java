package com.example.app.ui;

import android.content.res.Resources;
import android.view.LayoutInflater;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.ListAdapter;
import androidx.recyclerview.widget.RecyclerView;

import com.example.app.R;
import com.example.app.data.Course;
import com.example.app.databinding.ItemCourseCardBinding;

/** Course cards, used in the Home grid and in the list pane of Courses. */
public class CourseAdapter extends ListAdapter<Course, CourseAdapter.Holder> {

    public interface OnCourseClick {
        void onClick(@NonNull Course course);
    }

    private static final Object SELECTION = new Object();
    private final OnCourseClick onClick;
    private final boolean grid;
    private long selectedId = RecyclerView.NO_ID;

    /** @param grid reserves two title lines so cards next to each other have equal height */
    public CourseAdapter(boolean grid, @NonNull OnCourseClick onClick) {
        super(DIFF);
        this.grid = grid;
        this.onClick = onClick;
        // Restore the scroll position only once data is back.
        setStateRestorationPolicy(StateRestorationPolicy.PREVENT_WHEN_EMPTY);
    }

    /** Highlights the item shown in the detail pane. Pass RecyclerView.NO_ID to clear. */
    public void setSelectedId(long id) {
        if (id == selectedId) return; // a refresh would cause a layout, and layouts call this again
        long previous = selectedId;
        selectedId = id;
        for (int i = 0; i < getItemCount(); i++) {
            long item = getItem(i).id;
            if (item == previous || item == id) notifyItemChanged(i, SELECTION);
        }
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        ItemCourseCardBinding b = ItemCourseCardBinding.inflate(LayoutInflater.from(parent.getContext()), parent, false);
        if (grid) b.courseTitle.setMinLines(2);
        return new Holder(b);
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        Course course = getItem(position);
        holder.bind(course, course.id == selectedId);
        holder.binding.getRoot().setOnClickListener(v -> onClick.onClick(course));
    }

    public static final class Holder extends RecyclerView.ViewHolder {

        final ItemCourseCardBinding binding;

        Holder(@NonNull ItemCourseCardBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }

        void bind(@NonNull Course course, boolean selected) {
            Resources res = itemView.getResources();
            String lessons = res.getQuantityString(R.plurals.lesson_count, course.lessonCount, course.lessonCount);
            String progress = res.getString(R.string.progress_percent, course.progressPercent);
            binding.courseSubject.setText(course.subject);
            binding.courseTitle.setText(course.title);
            binding.courseMeta.setText(res.getString(R.string.course_meta, lessons, course.progressPercent));
            binding.courseProgress.setProgressCompat(course.progressPercent, false);
            binding.getRoot().setChecked(selected);
            // One focus stop per card for TalkBack.
            binding.getRoot().setContentDescription(
                    res.getString(R.string.course_card_description, course.title, course.subject, lessons, progress));
        }
    }

    private static final DiffUtil.ItemCallback<Course> DIFF = new DiffUtil.ItemCallback<Course>() {
        @Override
        public boolean areItemsTheSame(@NonNull Course a, @NonNull Course b) {
            return a.id == b.id;
        }

        @Override
        public boolean areContentsTheSame(@NonNull Course a, @NonNull Course b) {
            return a.equals(b);
        }
    };
}
