package com.example.app.ui.home;

import android.content.res.Resources;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.ViewCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.example.app.R;
import com.example.app.data.Course;
import com.example.app.databinding.ItemHomeHeaderBinding;
import com.example.app.ui.CourseAdapter;
import com.google.android.material.chip.Chip;

import java.util.Objects;

/** Single full-width item above the grid. */
class HomeHeaderAdapter extends RecyclerView.Adapter<HomeHeaderAdapter.Holder> {

    interface OnSubject {
        void onSelected(@Nullable String subject);
    }

    private final OnSubject onSubject;
    private final CourseAdapter.OnCourseClick onContinue;
    @Nullable private Course course;
    @Nullable private String subject;

    HomeHeaderAdapter(@NonNull OnSubject onSubject, @NonNull CourseAdapter.OnCourseClick onContinue) {
        this.onSubject = onSubject;
        this.onContinue = onContinue;
    }

    void update(@Nullable Course course, @Nullable String subject) {
        if (Objects.equals(course, this.course) && Objects.equals(subject, this.subject)) return;
        this.course = course;
        this.subject = subject;
        notifyItemChanged(0, course); // payload keeps the same holder, so the chips do not flash
    }

    @Override
    public int getItemCount() {
        return 1;
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        ItemHomeHeaderBinding b = ItemHomeHeaderBinding.inflate(LayoutInflater.from(parent.getContext()), parent, false);
        ViewCompat.setAccessibilityHeading(b.homeSectionTitle, true);
        for (String name : parent.getResources().getStringArray(R.array.subjects)) {
            Chip chip = (Chip) LayoutInflater.from(parent.getContext()).inflate(R.layout.item_filter_chip, b.homeSubjects, false);
            chip.setId(View.generateViewId());
            chip.setText(name);
            chip.setTag(name);
            chip.setOnClickListener(v -> onSubject.onSelected(chip.isChecked() ? name : null));
            b.homeSubjects.addView(chip);
        }
        return new Holder(b);
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        ItemHomeHeaderBinding b = holder.binding;
        Resources res = holder.itemView.getResources();
        b.continueCard.setVisibility(course == null ? View.GONE : View.VISIBLE);
        if (course != null) {
            b.continueTitle.setText(course.title);
            b.continueProgress.setProgressCompat(course.progressPercent, false);
            b.continueProgressLabel.setText(res.getString(R.string.progress_percent, course.progressPercent));
            b.continueButton.setOnClickListener(v -> onContinue.onClick(course));
        }
        for (int i = 0; i < b.homeSubjects.getChildCount(); i++) {
            Chip chip = (Chip) b.homeSubjects.getChildAt(i);
            chip.setChecked(chip.getTag().equals(subject));
        }
    }

    static final class Holder extends RecyclerView.ViewHolder {
        final ItemHomeHeaderBinding binding;

        Holder(@NonNull ItemHomeHeaderBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }
    }
}
