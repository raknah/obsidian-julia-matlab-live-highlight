/** Code for the sample on the settings page, chosen so that together they hold every kind of token. */
export const SAMPLES: Record<string, string> = {
  julia: `# mean of each column
function colmeans(A::Matrix, skip = false)
    n = size(A, 1)
    return [sum(A[:, j]) / n for j in axes(A, 2)]
end

@test colmeans([1.0 2.0; 3.0 4.0]) == [2.0, 3.0]
label = "all " * "columns"`,
  matlab: `% find spikes below a threshold
function idx = find_spikes(v, k)
    sigma = median(abs(v)) / 0.6745;
    idx = find(v < -k * sigma);
    if isempty(idx)
        disp('no spikes');
    end
end`,
  python: `# labels become ordered numbers
rating = {"Good": 2, "Fair": 1}

@cache
def encode(cars, column):
    values = cars[column].map(rating)
    return len(values), values`,
  r: `# standard error of the mean
sem <- function(x, na.rm = TRUE) {
  if (na.rm) x <- x[!is.na(x)]
  sd(x) / sqrt(length(x))
}
sem(c(4.1, 5.0, NA))`,
  sql: `-- long stays by ward
SELECT ward, COUNT(*) AS patients
FROM admissions
WHERE stay > 7 AND status = 'closed'
GROUP BY ward;`,
};
