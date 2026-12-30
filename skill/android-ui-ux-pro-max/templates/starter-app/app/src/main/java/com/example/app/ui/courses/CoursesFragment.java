package com.example.app.ui.courses;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.view.ViewCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import androidx.slidingpanelayout.widget.SlidingPaneLayout;

import com.example.app.MainActivity;
import com.example.app.R;
import com.example.app.data.Course;
import com.example.app.databinding.FragmentCoursesBinding;
import com.example.app.ui.CourseAdapter;
import com.example.app.ui.CoursesViewModel;
import com.example.app.ui.StateViews;
import com.example.app.ui.UiState;
import com.example.app.util.AppPrefs;
import com.example.app.util.Insets;
import com.google.android.material.search.SearchView;
import com.google.android.material.snackbar.Snackbar;

import java.util.List;

/**
 * List-detail. SlidingPaneLayout shows both panes when their widths fit and stacks them otherwise,
 * so the same code serves phones, tablets, foldables and split screen.
 */
public class CoursesFragment extends Fragment {

    public static final String ARG_OPEN_DETAIL = "open_detail";

    private FragmentCoursesBinding binding;
    private CoursesViewModel viewModel;
    private CourseAdapter adapter;
    private CourseAdapter results;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        binding = FragmentCoursesBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        viewModel = new ViewModelProvider(requireActivity()).get(CoursesViewModel.class);
        SlidingPaneLayout panes = binding.getRoot();
        panes.setLockMode(SlidingPaneLayout.LOCK_MODE_LOCKED); // no accidental swipe between panes
        Insets.padHorizontal(panes);
        Insets.padBottom(binding.courseList);
        Insets.padBottom(binding.courseDetail.detailScroll);
        ViewCompat.setAccessibilityHeading(binding.courseDetail.detailTitle, true);

        adapter = new CourseAdapter(false, course -> {
            viewModel.select(course.id);
            panes.openPane();
        });
        binding.courseList.setLayoutManager(new LinearLayoutManager(requireContext()));
        binding.courseList.setAdapter(adapter);

        setUpSearch(panes);

        PaneBackCallback back = new PaneBackCallback(panes);
        requireActivity().getOnBackPressedDispatcher().addCallback(getViewLifecycleOwner(), back);
        // Slideable = the panes are stacked. Recheck after each layout (rotation, resize, unfold).
        panes.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> onPanesChanged(back));
        binding.courseDetail.detailToolbar.setNavigationOnClickListener(v -> panes.closePane());

        viewModel.getState().observe(getViewLifecycleOwner(), state -> {
            StateViews.render(binding.coursesState, binding.courseList, state.status,
                    viewModel::reload, () -> viewModel.setSubject(null));
            if (state.status == UiState.Status.CONTENT) adapter.submitList(state.data);
            showResults(); // after a restart the text is back before the courses are
        });
        viewModel.getSelected().observe(getViewLifecycleOwner(), this::showDetail);

        // Opened from Home: go straight to the detail, once.
        if (savedInstanceState == null && getArguments() != null && getArguments().getBoolean(ARG_OPEN_DETAIL)) {
            panes.openPane();
        }
    }

    private void setUpSearch(SlidingPaneLayout panes) {
        SearchView search = binding.searchView;
        results = new CourseAdapter(false, course -> {
            rememberSearch();
            viewModel.select(course.id);
            search.hide();
            panes.openPane();
        });
        binding.searchResults.setLayoutManager(new LinearLayoutManager(requireContext()));
        binding.searchResults.setAdapter(results);
        Insets.padBottomWithIme(binding.searchResults);
        Insets.padBottomWithIme(binding.searchStart.getRoot());
        SearchStart.fill(binding.searchStart, this::searchFor);
        search.getEditText().setOnEditorActionListener((v, actionId, event) -> {
            rememberSearch();
            search.clearFocusAndHideKeyboard();
            return true;
        });

        search.setupWithSearchBar(binding.searchBar);
        // The list is in memory. Wait about 300 ms after the last key if you ask a server.
        search.getEditText().addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) { }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) { }

            @Override
            public void afterTextChanged(Editable s) {
                showResults();
            }
        });
        OnBackPressedCallback close = new OnBackPressedCallback(false) {
            @Override
            public void handleOnBackPressed() {
                search.hide();
            }
        };
        requireActivity().getOnBackPressedDispatcher().addCallback(getViewLifecycleOwner(), close);
        search.addTransitionListener((view, previous, current) -> {
            if (!isAdded()) return; // the closing animation can outlive the screen
            boolean open = current == SearchView.TransitionState.SHOWING || current == SearchView.TransitionState.SHOWN;
            close.setEnabled(open);
            ((MainActivity) requireActivity()).setBottomBarVisible(!open);
        });
    }

    private void showResults() {
        if (binding == null) return;
        String text = String.valueOf(binding.searchView.getText()).trim();
        List<Course> found = viewModel.search(text);
        results.submitList(found);
        binding.searchStart.getRoot().setVisibility(text.isEmpty() ? View.VISIBLE : View.GONE);
        binding.searchMessage.setVisibility(found.isEmpty() && !text.isEmpty() ? View.VISIBLE : View.GONE);
        binding.searchMessage.setText(getString(R.string.search_empty, text));
    }

    private void searchFor(String text) {
        binding.searchView.setText(text);
        binding.searchView.getEditText().setSelection(text.length());
        rememberSearch();
    }

    private void rememberSearch() {
        AppPrefs.addRecentSearch(requireContext(), String.valueOf(binding.searchView.getText()));
        SearchStart.showRecent(binding.searchStart, this::searchFor);
    }

    private void addToCalendar(Course course) {
        Intent event = new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.Events.TITLE, course.title);
        try {
            startActivity(event); // the calendar app asks before saving, so no permission is needed
        } catch (ActivityNotFoundException e) {
            Snackbar.make(binding.getRoot(), R.string.calendar_missing, Snackbar.LENGTH_LONG).show();
        }
    }

    private void share(Course course) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, getString(R.string.share_course, course.title, course.subject));
        startActivity(Intent.createChooser(send, null));
    }

    private void onPanesChanged(PaneBackCallback back) {
        if (binding == null) return;
        boolean stacked = binding.getRoot().isSlideable();
        back.setEnabled(stacked && binding.getRoot().isOpen());
        if (stacked) binding.courseDetail.detailToolbar.setNavigationIcon(R.drawable.ic_arrow_back);
        else binding.courseDetail.detailToolbar.setNavigationIcon(null);
        // Highlight the selection only while the detail is visible next to the list.
        Course selected = viewModel.getSelected().getValue();
        long id = stacked || selected == null ? RecyclerView.NO_ID : selected.id;
        binding.getRoot().post(() -> { if (binding != null) adapter.setSelectedId(id); });
    }

    private void showDetail(@Nullable Course course) {
        boolean has = course != null;
        binding.courseDetail.detailContent.setVisibility(has ? View.VISIBLE : View.GONE);
        binding.courseDetail.detailPlaceholder.setVisibility(has ? View.GONE : View.VISIBLE);
        if (!has) return;
        binding.courseDetail.detailSubject.setText(course.subject);
        binding.courseDetail.detailTitle.setText(course.title);
        binding.courseDetail.detailDescription.setText(course.description);
        binding.courseDetail.detailLessons.setText(
                getResources().getQuantityString(R.plurals.lesson_count, course.lessonCount, course.lessonCount));
        binding.courseDetail.detailProgress.setProgressCompat(course.progressPercent, true);
        binding.courseDetail.detailProgressLabel.setText(getString(R.string.progress_percent, course.progressPercent));
        binding.courseDetail.detailAction.setText(course.progressPercent == 0 ? R.string.action_start
                : course.progressPercent == 100 ? R.string.action_review : R.string.action_continue);
        binding.courseDetail.detailAction.setOnClickListener(v ->
                Snackbar.make(v, getString(R.string.course_opened, course.title), Snackbar.LENGTH_SHORT).show());
        binding.courseDetail.detailCalendar.setOnClickListener(v -> addToCalendar(course));
        binding.courseDetail.detailShare.setOnClickListener(v -> share(course));
        if (!binding.getRoot().isSlideable()) adapter.setSelectedId(course.id);
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
        adapter = null;
        results = null;
    }

    /** Back closes the detail pane while the panes are stacked. */
    private static final class PaneBackCallback extends OnBackPressedCallback implements SlidingPaneLayout.PanelSlideListener {

        private final SlidingPaneLayout panes;

        PaneBackCallback(@NonNull SlidingPaneLayout panes) {
            super(panes.isSlideable() && panes.isOpen());
            this.panes = panes;
            panes.addPanelSlideListener(this);
        }

        @Override
        public void handleOnBackPressed() {
            panes.closePane();
        }

        @Override
        public void onPanelSlide(@NonNull View panel, float slideOffset) { }

        @Override
        public void onPanelOpened(@NonNull View panel) {
            setEnabled(panes.isSlideable());
        }

        @Override
        public void onPanelClosed(@NonNull View panel) {
            setEnabled(false);
        }
    }
}
