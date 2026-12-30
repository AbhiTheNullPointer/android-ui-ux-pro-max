package com.example.app.ui.home;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;
import androidx.recyclerview.widget.ConcatAdapter;

import com.example.app.R;
import com.example.app.data.Course;
import com.example.app.databinding.FragmentHomeBinding;
import com.example.app.ui.CourseAdapter;
import com.example.app.ui.CoursesViewModel;
import com.example.app.ui.StateViews;
import com.example.app.ui.UiState;
import com.example.app.ui.courses.CoursesFragment;
import com.example.app.util.AdaptiveGrid;
import com.example.app.util.AppBars;
import com.example.app.util.Insets;

/** Dashboard: header (greeting, continue card, subject chips) and an adaptive course grid in one list. */
public class HomeFragment extends Fragment {

    private FragmentHomeBinding binding;
    private CoursesViewModel viewModel;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        binding = FragmentHomeBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        viewModel = new ViewModelProvider(requireActivity()).get(CoursesViewModel.class);
        Insets.padHorizontal(binding.getRoot());
        Insets.padBottom(binding.homeList);
        AppBars.growForLargeText(binding.homeToolbar);
        AppBars.collapseWhenShort(binding.homeAppBar);

        HomeHeaderAdapter header = new HomeHeaderAdapter(viewModel::setSubject, this::openCourse);
        CourseAdapter courses = new CourseAdapter(true, this::openCourse);
        AdaptiveGrid.attach(binding.homeList, getResources().getDimensionPixelSize(R.dimen.grid_item_min_width),
                position -> position == 0);
        binding.homeList.setAdapter(new ConcatAdapter(header, courses));
        binding.homeRefresh.setOnRefreshListener(() -> {
            binding.homeRefresh.setRefreshing(false);
            viewModel.reload();
        });

        viewModel.getState().observe(getViewLifecycleOwner(), state -> {
            StateViews.render(binding.homeState, binding.homeRefresh, state.status,
                    viewModel::reload, () -> viewModel.setSubject(null));
            if (state.status == UiState.Status.CONTENT) {
                header.update(viewModel.getContinueCourse(), viewModel.getSubject());
                courses.submitList(state.data);
            }
        });
    }

    private void openCourse(@NonNull Course course) {
        viewModel.select(course.id);
        Bundle args = new Bundle();
        args.putBoolean(CoursesFragment.ARG_OPEN_DETAIL, true);
        // Home stays on the back stack, so Back returns to it.
        NavHostFragment.findNavController(this).navigate(R.id.nav_courses, args);
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
