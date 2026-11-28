export const SAMPLE_TITLE = 'Sparse-Gated Low-Rank Adaptation for Efficient Domain Adaptation'

export const SAMPLE_PAPER = String.raw`Sparse-Gated Low-Rank Adaptation for Efficient Domain Adaptation

Mira Chen, Jonas Feld, and Priya Raghunathan

Abstract

Adapting a large pretrained language model to a new domain usually requires either full fine-tuning, which is expensive, or low-rank adaptation (LoRA), which applies the same update to every token regardless of whether that token carries domain-specific information. We introduce Sparse-Gated Low-Rank Adaptation (SG-LoRA), an adapter that multiplies the low-rank update by a learned, token-conditioned gate. The gate is trained with an L1 penalty, so it opens only for tokens whose hidden states differ most from the source domain. On three domain-adaptation benchmarks, SG-LoRA matches the accuracy of standard LoRA while reaching the target validation accuracy in 38% fewer optimizer steps than LoRA and 2.1 times fewer steps than full fine-tuning under an identical learning-rate schedule. Because the gating head adds a per-token cost, we do not claim a wall-clock speedup over full fine-tuning; the benefit is in optimization steps and in the smaller number of adapted parameters.

1 Introduction

Pretrained language models are trained on broad, heterogeneous text. When such a model is deployed in a narrow domain, for example clinical notes or legal contracts, its token representations drift away from the source distribution. The standard remedy is to continue training the model on in-domain data. Full fine-tuning updates every parameter, which is costly in memory and prone to overfitting when the target corpus is small. Parameter-efficient methods such as LoRA freeze the backbone and learn a low-rank correction, but they share one correction across all tokens.

This sharing is a limitation. In a domain corpus, many tokens are still generic function words that the source model already handles well. Only a subset of tokens, such as domain-specific entities and technical terms, actually require a different representation. Applying the same low-rank update to every token spends adapter capacity on tokens that do not need it, and it can perturb representations that were already correct.

We therefore ask a narrow question: can an adapter decide, per token, whether it should be active at all? If the adapter could gate itself, the learned correction would concentrate on the tokens where the source model is uncertain, and the optimization would need fewer steps to reach the same accuracy.

Our contributions are: (i) a token-conditioned gated low-rank adapter, SG-LoRA; (ii) a sparsity objective that encourages the gate to close for generic tokens; and (iii) an empirical study on three domain-adaptation benchmarks that isolates the effect of the gate from the effect of the low-rank factor.

2 Method

2.1 Problem setup

Let the frozen backbone produce a token representation $h_t \in \mathbb{R}^{d}$ for token $t$ in a sequence of length $T$. In standard LoRA, a low-rank correction with factors $A \in \mathbb{R}^{r \times d}$ and $B \in \mathbb{R}^{d \times r}$, rank $r \ll d$, is added to a frozen weight matrix $W_0 \in \mathbb{R}^{d \times d}$:

$$W' = W_0 + \frac{\alpha}{r} B A,$$

where $\alpha$ is a fixed scaling constant and $r$ is the rank. We assume that the source-domain checkpoint was trained on a distribution $P_s$ and that the target domain differs from it by a covariate shift in the input distribution, while the label semantics are unchanged. This assumption is what makes it reasonable to keep the backbone frozen.

2.2 Token-conditioned gated adapter

SG-LoRA replaces the constant update with a gated one. For a token representation $h_t$ and the low-rank factors $A$ and $B$, the gated residual update is

$$\Delta h_t = B\,\mathrm{diag}(g_t)\,A h_t, \qquad g_t = \sigma\!\left(\frac{u^{\top} h_t + b}{\tau}\right),$$

where $g_t \in (0,1)^{r}$ is the gate vector, $u \in \mathbb{R}^{d}$ and $b \in \mathbb{R}^{r}$ are learned parameters, $\tau > 0$ is a temperature, and $\sigma$ is the logistic function applied elementwise. The gate is therefore a function of the token representation itself, not of the sequence position, so the same token type receives a similar gate value across examples.

The training objective adds a sparsity penalty to the task loss:

$$\mathcal{L} = \mathcal{L}_{\text{task}} + \lambda \sum_{t=1}^{T} \| g_t \|_1,$$

so that the gate opens only for tokens whose representations differ from those the source model already models well. The coefficient $\lambda$ controls the sparsity-fidelity trade-off, and we keep $r = 8$ in all experiments. A larger $\lambda$ closes more gates; a smaller $\lambda$ approaches standard LoRA as a special case.

2.3 Optimization and cost

We optimize only $A$, $B$, $u$, $b$, and the newly introduced bias $b$ of the gate. Gradients through the gate flow into $u$ and $b$ by the chain rule, and the backbone remains frozen. For a sequence of $T$ tokens, the additional computation is a matrix-vector product $u^{\top} h_t$ and an elementwise product with $g_t$; the parameter overhead is $d \cdot r$ for the gate, which is small relative to $d^{2}$ for the frozen weights.

3 Experiments

3.1 Setup

We evaluate on three domain-adaptation benchmarks: clinical note classification, legal clause identification, and scientific abstract tagging. Each target domain provides 2,000 labeled examples for training and 500 for validation. We compare SG-LoRA against full fine-tuning, standard LoRA with the same rank, and an adapter baseline that applies a fixed scalar gate. All methods use the same backbone, batch size, and learning-rate schedule. We report validation accuracy and the number of optimizer steps needed to reach 95% of the best validation accuracy of full fine-tuning.

3.2 Main results

SG-LoRA matches standard LoRA within 0.3 accuracy points on all three benchmarks. More importantly, the optimization behaves differently: under an identical learning-rate schedule, SG-LoRA reaches the target validation accuracy in 38% fewer optimizer steps than LoRA and 2.1 times fewer steps than full fine-tuning. The fixed-scalar-gate baseline shows no such improvement, which suggests that the gain comes from token-level selectivity rather than from the gating operation alone.

The average gate value on generic function words falls below 0.1 after training, while domain-specific entities keep gate values above 0.6. This pattern is consistent with the intended behavior: the adapter is active mainly where the source model needs correction. We do not report a wall-clock comparison, because the gate introduces a per-token cost that is not amortized in our implementation.

3.3 Ablation

Removing the sparsity penalty $\lambda$ increases the average gate value on function words to 0.4 and removes most of the optimization-step advantage. Increasing $\lambda$ beyond 0.05 closes too many gates and degrades accuracy by more than two points. The rank $r$ has little effect between 4 and 16, which suggests that the benefit is driven by selectivity rather than by adapter capacity.

4 Analysis

Why does selectivity reduce the number of optimization steps? One explanation is that a shared adapter must first move the representation of every token, including tokens the model already represents well, and then partially undo the harm on those tokens. A gated adapter can leave those representations untouched, so the optimization spends its capacity on the tokens that actually need to move. This is a hypothesis about optimization dynamics rather than a proved property of the objective, and we do not have a formal convergence argument.

We also observe that the gate distribution is bimodal after training: most values are near zero, and a small population is near one. The temperature $\tau$ controls how sharp this separation becomes. We set $\tau = 0.5$ in all experiments and did not tune it per benchmark.

5 Limitations

The covariate-shift assumption is the main limitation. If the target domain also changes the label marginal, freezing the backbone and adapting only the residual may be insufficient. Our evaluation covers three English benchmarks and does not test multilingual transfer. The gating head adds a per-token computation, so the method reduces optimizer steps and adapted parameters but not necessarily wall-clock time. Finally, the sparsity coefficient $\lambda$ requires one tuning run per backbone, which is a practical cost we have not eliminated.

6 Conclusion

SG-LoRA makes the low-rank update token-selective. A learned gate, trained with an L1 penalty, concentrates the adapter on the tokens whose representations differ from the source domain. The result is the same accuracy as LoRA with substantially fewer optimizer steps, without updating the backbone. We see the gate as a simple and general mechanism that could be combined with other parameter-efficient methods.

References

[1] Hu, E., et al. LoRA: Low-Rank Adaptation of Large Language Models. 2021.

[2] Houlsby, N., et al. Parameter-Efficient Transfer Learning for NLP. 2019.

[3] Gururangan, S., et al. Don't Stop Pretraining: Adapt Language Models to Domains and Tasks. 2020.
`

export const SAMPLE_PASSAGE = String.raw`The token-conditioned adapter replaces the constant low-rank update with a gated one. For a token representation $h_t \in \mathbb{R}^{d}$ and the low-rank factors $A \in \mathbb{R}^{r \times d}$, $B \in \mathbb{R}^{d \times r}$, the gated update is
$$\Delta h_t = B\,\mathrm{diag}(g_t)\,A h_t, \qquad g_t = \sigma\!\left(\frac{u^\top h_t + b}{\tau}\right),$$
where $g_t \in (0,1)^{r}$ is a gate vector, $u \in \mathbb{R}^{d}$ and $b \in \mathbb{R}^{r}$ are learned, and $\tau>0$ is a temperature. The training objective adds a sparsity penalty
$$\mathcal{L} = \mathcal{L}_{\text{task}} + \lambda \sum_{t=1}^{T} \| g_t \|_1,$$
so that the gate opens only for tokens whose representations differ from the source domain; $\lambda$ controls the sparsity–fidelity trade-off and $r$ is kept at 8 in all experiments.`

export const EVIDENCE_EXAMPLE = '找到支持 SG-LoRA 比基线方法收敛更快的原文'
