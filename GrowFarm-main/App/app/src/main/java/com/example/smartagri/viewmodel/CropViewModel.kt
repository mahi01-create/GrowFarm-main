
package com.example.smartagri.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.smartagri.data.model.CropRequest
import com.example.smartagri.repository.CropRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class CropViewModel: ViewModel() {
    private val repo = CropRepository()

    private val _crop = MutableStateFlow<String?>(null)
    val crop: StateFlow<String?> = _crop

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error

    fun fetchRecommendation(req: CropRequest) {
        viewModelScope.launch {
            try {
                _error.value = null
                val res = repo.recommendCrop(req)
                _crop.value = res.recommendedCrop
            } catch (e: Exception) {
                _error.value = e.message ?: "Failed to fetch recommendation"
            }
        }
    }
}
