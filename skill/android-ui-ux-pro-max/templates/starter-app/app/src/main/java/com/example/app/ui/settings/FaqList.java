package com.example.app.ui.settings;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;

import androidx.annotation.NonNull;
import androidx.core.view.ViewCompat;
import androidx.interpolator.view.animation.FastOutSlowInInterpolator;
import androidx.transition.ChangeBounds;
import androidx.transition.Fade;
import androidx.transition.TransitionManager;
import androidx.transition.TransitionSet;

import com.example.app.R;
import com.example.app.databinding.ItemFaqBinding;
import com.google.android.material.motion.MotionUtils;

/** Questions that expand and collapse. Several can be open at once. */
final class FaqList {

    private FaqList() { }

    /**
     * @param animated the parent of everything that moves when an answer opens, not just the list
     * @param open     one entry per question; updated on every tap, so the caller can save it
     */
    static void fill(@NonNull LinearLayout list, @NonNull ViewGroup animated, @NonNull boolean[] open) {
        String[] questions = list.getResources().getStringArray(R.array.faq_questions);
        String[] answers = list.getResources().getStringArray(R.array.faq_answers);
        for (int i = 0; i < questions.length; i++) {
            ItemFaqBinding row = ItemFaqBinding.inflate(LayoutInflater.from(list.getContext()), list, true);
            row.faqQuestion.setText(questions[i]);
            row.faqAnswer.setText(answers[i]);
            show(row, open[i]);
            row.faqArrow.setRotation(open[i] ? 180 : 0);
            int index = i;
            row.faqHeader.setOnClickListener(v -> {
                open[index] = !open[index];
                TransitionManager.beginDelayedTransition(animated, transition(list));
                show(row, open[index]);
                row.faqArrow.animate().rotation(open[index] ? 180 : 0).setDuration(duration(list)).start();
            });
        }
    }

    private static void show(ItemFaqBinding row, boolean open) {
        row.faqAnswer.setVisibility(open ? View.VISIBLE : View.GONE);
        // Screen readers say the state after the question.
        ViewCompat.setStateDescription(row.faqHeader, row.getRoot().getResources().getString(
                open ? R.string.state_expanded : R.string.state_collapsed));
    }

    private static TransitionSet transition(View view) {
        TransitionSet set = new TransitionSet().addTransition(new ChangeBounds()).addTransition(new Fade());
        set.setOrdering(TransitionSet.ORDERING_TOGETHER);
        set.setDuration(duration(view));
        set.setInterpolator(MotionUtils.resolveThemeInterpolator(view.getContext(),
                com.google.android.material.R.attr.motionEasingStandardInterpolator, new FastOutSlowInInterpolator()));
        return set;
    }

    private static int duration(View view) {
        return MotionUtils.resolveThemeDuration(view.getContext(), com.google.android.material.R.attr.motionDurationMedium2, 300);
    }
}
